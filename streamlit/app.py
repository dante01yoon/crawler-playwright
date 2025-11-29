import json
from pathlib import Path
import subprocess
import pandas as pd
import streamlit as st

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "screener-cache.json"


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


def main():
    st.set_page_config(page_title="TradingView 거래량 Top 50", page_icon="📈", layout="wide")
    st.title("TradingView 거래량 Top 50 대시보드")

    with st.sidebar:
        st.header("동기화")
        if st.button("크롤 새로고침"):
            trigger_crawl()
        st.markdown("데이터 파일: `data/screener-cache.json`")
        st.markdown("크롤 명령: `npm run crawl`")

    payload = load_data()
    rows = payload.get("rows") if payload else []
    fetched_at = payload.get("fetchedAt") if payload else None
    df = as_dataframe(rows)

    if df.empty:
        st.warning("데이터가 없습니다. 사이드바에서 '크롤 새로고침'을 눌러주세요.")
    else:
        render_tables(df, fetched_at)


if __name__ == "__main__":
    main()
