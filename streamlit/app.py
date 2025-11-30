import json
import os
import random
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
import subprocess
import pandas as pd
import plotly.graph_objects as go
import streamlit as st

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "screener-cache.json"


def normalize_ticker(raw: str | None) -> str | None:
    if not raw:
        return None
    import re

    # Extract leading ticker up to 5 chars (optionally +.suffix). Handles artifacts like "NVDANVIDIA CorporationD".
    match = re.match(r"^[A-Z0-9]{1,5}(?:\.[A-Z0-9]{1,3})?", raw)
    return match.group(0) if match else raw.strip()


def load_data():
    if DATA_PATH.exists():
        with open(DATA_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return None


def trigger_crawl():
    """Run the Playwright crawler via npm script; assumes deps are installed."""
    try:
        subprocess.run(
            ["npm", "run", "crawl"],
            cwd=Path(__file__).resolve().parents[1],
            check=True,
        )
    except Exception as exc:  # noqa: BLE001
        st.error(f"크롤 실행 실패: {exc}")


def as_dataframe(rows):
    if not rows:
        return pd.DataFrame()
    df = pd.DataFrame(rows)
    if "ticker" in df.columns:
        df["ticker"] = df["ticker"].apply(normalize_ticker)
    # Clean numeric columns if they are strings
    for col in ["price", "changePercent", "changeAbsolute", "volume"]:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
    return df


def render_tables(df: pd.DataFrame, fetched_at: str | None):
    st.subheader("거래량 Top 50")
    st.caption(f"크롤 시각: {fetched_at or '알 수 없음'}")
    st.dataframe(
        df[["ticker", "price", "changePercent", "changeAbsolute", "volume"]] if not df.empty else df,
        use_container_width=True,
    )

    if df.empty:
        return

    st.subheader("상승/하락 상위")
    movers = (
        df.sort_values(by="changePercent", ascending=False)
        .dropna(subset=["changePercent"])
        .head(5)[["ticker", "price", "changePercent", "volume"]]
    )
    losers = (
        df.sort_values(by="changePercent", ascending=True)
        .dropna(subset=["changePercent"])
        .head(5)[["ticker", "price", "changePercent", "volume"]]
    )
    cols = st.columns(2)
    with cols[0]:
        st.write("상승 상위 5")
        st.table(movers)
    with cols[1]:
        st.write("하락 상위 5")
        st.table(losers)


def render_candlestick(ticker: str, latest_price: float | None):
    # 간이 OHLC 생성 (실데이터 연결 전까지는 최근 가격을 중심으로 랜덤 변동)
    if latest_price is None:
        st.info("가격 정보가 없어 캔들 차트를 표시할 수 없습니다.")
        return
    base = latest_price
    periods = 40
    dates = [datetime.utcnow() - timedelta(minutes=periods - i) for i in range(periods)]
    opens, highs, lows, closes = [], [], [], []
    curr = base
    for _ in range(periods):
        change = random.uniform(-0.02, 0.02) * curr
        o = curr
        c = curr + change
        lo = min(o, c) - abs(change) * random.uniform(0.2, 0.6)
        hi = max(o, c) + abs(change) * random.uniform(0.2, 0.6)
        opens.append(o)
        closes.append(c)
        lows.append(lo)
        highs.append(hi)
        curr = c
    fig = go.Figure(
        data=go.Candlestick(
            x=dates,
            open=opens,
            high=highs,
            low=lows,
            close=closes,
            increasing_line_color="#2ecc71",
            decreasing_line_color="#e74c3c",
        )
    )
    fig.update_layout(margin=dict(l=0, r=0, t=20, b=0), height=360)
    st.plotly_chart(fig, use_container_width=True)


def render_news_tab(ticker: str):
    if not ticker:
        st.info("뉴스를 보려면 티커를 선택하세요.")
        return

    norm_ticker = normalize_ticker(ticker)
    if not norm_ticker:
        st.info("유효한 티커가 없습니다.")
        return
    symbol = norm_ticker if ":" in (norm_ticker or "") else f"NASDAQ:{norm_ticker}"
    cache_file = ROOT / "data" / f"news-{symbol.replace(':', '-')}.json"

    def load_news():
        if not cache_file.exists():
            return None
        try:
            with open(cache_file, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return None

    news = load_news()
    if not news or not news.get("items"):
        env = os.environ.copy()
        env["NEWS_TICKER"] = symbol
        try:
            subprocess.run(
                ["npm", "run", "crawl:news"],
                cwd=ROOT,
                check=True,
                env=env,
            )
            news = load_news()
        except Exception as exc:  # noqa: BLE001
            st.error(f"뉴스를 불러오지 못했습니다: {exc}")
            return

    items = news.get("items", []) if news else []
    if items:
        for item in items:
            title = item.get("title") or "(제목 없음)"
            link = item.get("link") or "#"
            source = item.get("source") or ""
            time_text = item.get("time") or ""
            st.markdown(f"- [{title}]({link})  \n  {source} · {time_text}")
    else:
        st.info("표시할 뉴스가 없습니다.")


def main():
    st.set_page_config(page_title="TradingView 거래량 Top 50", page_icon="📈", layout="wide")
    st.title("TradingView 거래량 Top 50 대시보드")

    if "watchlist" not in st.session_state:
        st.session_state.watchlist = []
    if "auto_refresh" not in st.session_state:
        st.session_state.auto_refresh = False

    with st.sidebar:
        st.header("설정")
        st.markdown("데이터 파일: `data/screener-cache.json`")
        st.markdown("크롤 명령: `npm run crawl`")

        st.subheader("관심 종목")
        new_ticker = st.text_input("티커 추가", placeholder="예: NVDA")
        add_btn = st.button("추가")
        if add_btn and new_ticker:
            ticker = normalize_ticker(new_ticker.strip().upper()) or new_ticker.strip().upper()
            if ticker and ticker not in st.session_state.watchlist:
                st.session_state.watchlist.append(ticker)
        if st.session_state.watchlist:
            st.write("현재 목록:", ", ".join(st.session_state.watchlist))

        st.subheader("동기화")
        if st.button("크롤 새로고침"):
            trigger_crawl()
        auto_refresh = st.checkbox("자동 갱신(전광판)", value=st.session_state.auto_refresh)
        st.session_state.auto_refresh = auto_refresh
        interval = st.slider("자동 갱신 주기(초)", min_value=5, max_value=60, value=10, step=5)

    payload = load_data()
    rows = payload.get("rows") if payload else []
    fetched_at = payload.get("fetchedAt") if payload else None
    df = as_dataframe(rows)

    # 기본 Watchlist
    default_watchlist = df.head(5)["ticker"].dropna().tolist() if not df.empty else []

    tab_price, tab_news = st.tabs(["📈 실시간 시세", "📰 관련 뉴스"])

    with tab_price:
        placeholder = st.empty()
        iteration = 0
        while True:
            iteration += 1
            latest_payload = load_data()
            latest_rows = latest_payload.get("rows") if latest_payload else rows
            latest_df = as_dataframe(latest_rows)
            all_watchlist = list(
                dict.fromkeys(default_watchlist + [normalize_ticker(t) or t for t in st.session_state.watchlist])
            )
            ticker_sel = None
            if all_watchlist:
                ticker_sel = st.selectbox("캔들 차트 티커 선택", options=all_watchlist, index=0)

            with placeholder.container():
                if latest_df.empty:
                    st.warning("데이터가 없습니다. 사이드바에서 '크롤 새로고침'을 눌러주세요.")
                else:
                    render_tables(latest_df, latest_payload.get("fetchedAt") if latest_payload else fetched_at)
                    if ticker_sel:
                        latest_price = None
                        match = latest_df[latest_df["ticker"] == ticker_sel]
                        if not match.empty:
                            latest_price = match.iloc[0]["price"]
                        st.subheader(f"{ticker_sel} 캔들 차트 (샘플 데이터)")
                        render_candlestick(ticker_sel, latest_price)

            if not st.session_state.auto_refresh:
                break
            time.sleep(interval)
            # 안전 장치: 너무 오래 루프 돌지 않도록
            if iteration >= 30:
                st.info("자동 갱신 루프를 종료했습니다(30회 제한).")
                st.session_state.auto_refresh = False
                break

    with tab_news:
        ticker_for_news = None
        if df.empty and not st.session_state.watchlist:
            st.info("표시할 티커가 없습니다. 데이터를 크롤하거나 관심 종목을 추가하세요.")
        else:
            candidates = df["ticker"].dropna().tolist() if not df.empty else []
            candidates = list(
                dict.fromkeys(
                    [normalize_ticker(c) or c for c in candidates]
                    + [normalize_ticker(t) or t for t in st.session_state.watchlist]
                )
            )
            if candidates:
                ticker_for_news = st.selectbox("뉴스 티커 선택", options=candidates, index=0)
                render_news_tab(ticker_for_news)
            else:
                st.info("표시할 티커가 없습니다. 관심 종목을 추가하세요.")


if __name__ == "__main__":
    main()
