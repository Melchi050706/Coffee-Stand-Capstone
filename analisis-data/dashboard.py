from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import streamlit as st

st.set_page_config(
    page_title="Coffee Stand Analytics Dashboard",
    page_icon="☕",
    layout="wide",
    initial_sidebar_state="expanded",
)

sns.set_theme(style="whitegrid")
BASE_DIR = Path(__file__).resolve().parent


def format_rp(nilai: float) -> str:
    return f"Rp{nilai:,.0f}".replace(",", ".")


def read_clean_csv(source) -> pd.DataFrame:
    df = pd.read_csv(source, sep=None, engine="python", encoding="utf-8-sig")
    if len(df.columns) == 1:
        if hasattr(source, "seek"):
            source.seek(0)
        df = pd.read_csv(source, sep=";", encoding="utf-8-sig")
    df.columns = df.columns.str.strip()
    return df


def klasifikasi_grup(row: pd.Series) -> str:
    if row["Addon"] == 1:
        return "Topping/Addon"
    elif row["Coffee"] == 1:
        return "Coffee"
    elif row["Non_Coffee"] == 1:
        return "Non-Coffee"
    elif row["Snack"] == 1:
        return "Snack"
    return "Heavy Meal"


def prepare_sales_df(df_raw: pd.DataFrame) -> pd.DataFrame:
    df = df_raw.copy()
    df["waktu_wita"] = pd.to_datetime(
        df["waktu_wita"], dayfirst=True, format="mixed"
    )
    df["tanggal"] = pd.to_datetime(
        df["tanggal"], dayfirst=True, format="mixed"
    )
    df["jam"] = df["jam"].astype(int)
    df["qty"] = df["qty"].astype(int)
    df["total_harga"] = df["total_harga"].astype(int)

    df["grup_produk"] = df.apply(klasifikasi_grup, axis=1)
    df["is_coffee_main"] = (df["Coffee"] == 1) & (df["Addon"] == 0)
    df["is_non_coffee_main"] = (df["Non_Coffee"] == 1) & (
        df["Addon"] == 0
    )
    df["is_main_drink"] = (
        df["is_coffee_main"] | df["is_non_coffee_main"]
    )
    df["is_addon"] = df["Addon"] == 1

    hari_ke = (df["tanggal"] - df["tanggal"].min()).dt.days
    df["minggu_num"] = (hari_ke // 7) + 1
    label_minggu = {
        1: "Minggu 1 (1-7 Des)",
        2: "Minggu 2 (8-14 Des)",
        3: "Minggu 3 (15-21 Des)",
        4: "Minggu 4 (22-28 Des)",
        5: "Minggu 5* (29-31 Des)",
    }
    df["periode_minggu"] = df["minggu_num"].map(
        lambda x: label_minggu.get(x, f"Minggu {x}")
    )
    return df


@st.cache_data
def load_default_data():
    df_menu = read_clean_csv(BASE_DIR / "clean_menu.csv")
    df_sales_raw = read_clean_csv(BASE_DIR / "clean_sales.csv")
    return df_menu, prepare_sales_df(df_sales_raw)


df_menu, df_sales = load_default_data()

# ==================== SIDEBAR: PEMBARUAN DATA & FILTER ====================
st.sidebar.header("Pembaruan Sumber Data")
uploaded_file = st.sidebar.file_uploader(
    "Unggah Data Penjualan Baru (CSV)",
    type=["csv"],
    help="Unggah file CSV dengan struktur kolom yang sama seperti clean_sales.csv untuk memperbarui dasbor.",
)

if uploaded_file is not None:
    try:
        df_uploaded_raw = read_clean_csv(uploaded_file)
        kolom_wajib = {
            "transaction_id", "waktu_wita", "tanggal", "jam", "tipe_hari",
            "segmen_waktu", "qty", "total_harga", "Coffee", "Non_Coffee",
            "Snack", "Addon", "rating_skala_5", "title", "category", "price",
        }
        if not kolom_wajib.issubset(set(df_uploaded_raw.columns)):
            st.sidebar.error("Struktur kolom CSV tidak sesuai. Menggunakan data bawaan.")
        else:
            df_sales = prepare_sales_df(df_uploaded_raw)
            st.sidebar.success(f"Data diperbarui ({len(df_sales):,} baris).")
    except Exception as e:
        st.sidebar.error(f"Gagal membaca file: {e}")

st.sidebar.markdown("---")
st.sidebar.header("Filter Analisis")

min_date = df_sales["tanggal"].min().date()
max_date = df_sales["tanggal"].max().date()

date_range = st.sidebar.date_input(
    "Rentang Tanggal",
    value=(min_date, max_date),
    min_value=min_date,
    max_value=max_date,
)

tipe_hari_opsi = ["Semua"] + sorted(df_sales["tipe_hari"].unique().tolist())
pilih_tipe_hari = st.sidebar.selectbox("Tipe Hari Operasional", tipe_hari_opsi)

segmen_opsi = ["Semua"] + sorted(df_sales["segmen_waktu"].unique().tolist())
pilih_segmen = st.sidebar.selectbox("Segmen Waktu", segmen_opsi)

semua_grup = ["Non-Coffee", "Coffee", "Heavy Meal", "Snack", "Topping/Addon"]
pilih_grup = st.sidebar.multiselect(
    "Kelompok Produk",
    options=semua_grup,
    default=semua_grup,
)

st.sidebar.markdown("---")
st.sidebar.caption(
    "**Catatan Dataset:** Data bawaan merupakan **dataset dummy (sintetis)** "
    "periode 30 hari (Desember 2024) untuk demonstrasi analitik, bukan transaksi "
    "riil Coffee Stand Tenggarong."
)

# Terapkan filter
df_filtered = df_sales.copy()

if isinstance(date_range, tuple) and len(date_range) == 2:
    start_date, end_date = date_range
    df_filtered = df_filtered[
        (df_filtered["tanggal"].dt.date >= start_date)
        & (df_filtered["tanggal"].dt.date <= end_date)
    ]

if pilih_tipe_hari != "Semua":
    df_filtered = df_filtered[df_filtered["tipe_hari"] == pilih_tipe_hari]

if pilih_segmen != "Semua":
    df_filtered = df_filtered[df_filtered["segmen_waktu"] == pilih_segmen]

if pilih_grup:
    df_filtered = df_filtered[df_filtered["grup_produk"].isin(pilih_grup)]
else:
    df_filtered = df_filtered.iloc[0:0]

# ==================== HEADER & KPI ====================
st.title("☕ Coffee Stand — Business & Sales Analytics Dashboard")
st.markdown(
    "Dasbor interaktif pendukung keputusan operasional, kurasi katalog digital, "
    "dan strategi promosi **Coffee Stand (Tenggarong)** berdasarkan 5 *S.M.A.R.T. Business Questions*."
)

if df_filtered.empty:
    st.warning(
        "Tidak ada data transaksi yang sesuai dengan kombinasi filter saat ini. "
        "Silakan ubah rentang tanggal atau pilih minimal satu kelompok produk di panel kiri."
    )
    st.stop()

total_omzet = df_filtered["total_harga"].sum()
total_trx = df_filtered["transaction_id"].nunique()
total_unit = df_filtered["qty"].sum()
aov_global = total_omzet / total_trx if total_trx > 0 else 0

col1, col2, col3, col4 = st.columns(4)
col1.metric("Total Omzet Kotor", format_rp(total_omzet))
col2.metric("Total Transaksi Unik", f"{total_trx:,} sesi")
col3.metric("Total Item Terjual", f"{total_unit:,} unit")
col4.metric("Average Order Value (AOV)", format_rp(aov_global))

st.markdown("---")

# ==================== TABS ANALISIS ====================
tab1, tab2, tab3, tab4 = st.tabs(
    [
        "⏰ Jam Sibuk & Tren Waktu (Q1 & Q4)",
        "🏆 Menu Unggulan & Slow-Moving (Q2 & Q4)",
        "🍨 Bundling Topping & AOV (Q3 & Q5)",
        "💡 Rekomendasi & Unduh Data",
    ]
)

# -------------------- TAB 1: Q1 & TREN MINGGUAN Q4 --------------------
with tab1:
    st.subheader("1. Analisis Jam Sibuk Operasional (Peak Hours)")
    st.caption(
        "Memetakan distribusi volume item dan frekuensi transaksi berdasarkan jam operasional (WITA) dan hari."
    )

    peak_hours = df_filtered.groupby(["tipe_hari", "jam"], as_index=False).agg(
        jumlah_transaksi=("transaction_id", "nunique"),
        total_item=("qty", "sum"),
        total_omzet=("total_harga", "sum"),
    )

    top_hours = (
        df_filtered.groupby("jam", as_index=False)
        .agg(
            jumlah_transaksi=("transaction_id", "nunique"),
            total_item=("qty", "sum"),
            total_omzet=("total_harga", "sum"),
        )
        .sort_values(by="total_item", ascending=False)
    )

    c1, c2 = st.columns([1.4, 1.6])
    with c1:
        fig_line, ax_line = plt.subplots(figsize=(8, 4.5))
        sns.lineplot(
            data=peak_hours,
            x="jam",
            y="total_item",
            hue="tipe_hari",
            marker="o",
            linewidth=2.3,
            ax=ax_line,
        )
        ax_line.set_title("Volume Item Terjual per Jam (Hari Kerja vs. Akhir Pekan)")
        ax_line.set_xlabel("Jam Operasional (WITA)")
        ax_line.set_ylabel("Total Item Terjual (Unit)")
        ax_line.set_xticks(range(0, 24, 2))
        st.pyplot(fig_line, width="stretch")
        plt.close(fig_line)

    with c2:
        urutan_hari = [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
        ]
        heatmap_data = df_filtered.pivot_table(
            index="nama_hari",
            columns="jam",
            values="qty",
            aggfunc="sum",
            fill_value=0,
        )
        hari_tersedia = [h for h in urutan_hari if h in heatmap_data.index]
        heatmap_data = heatmap_data.reindex(
            index=hari_tersedia, columns=range(24), fill_value=0
        )

        fig_hm, ax_hm = plt.subplots(figsize=(9, 4.5))
        sns.heatmap(
            heatmap_data,
            cmap="YlOrBr",
            ax=ax_hm,
            cbar_kws={"label": "Unit Terjual"},
        )
        ax_hm.set_title("Heatmap Kepadatan Penjualan per Hari & Jam")
        ax_hm.set_xlabel("Jam Operasional (WITA)")
        ax_hm.set_ylabel("Hari")
        st.pyplot(fig_hm, width="stretch")
        plt.close(fig_hm)

    with st.expander("Lihat Tabel Top 5 Jam Tersibuk"):
        top_hours_disp = top_hours.head(5).copy()
        top_hours_disp["total_omzet"] = top_hours_disp["total_omzet"].apply(format_rp)
        st.dataframe(top_hours_disp, width="stretch", hide_index=True)

    st.markdown("---")
    st.subheader("2. Tren Omzet Mingguan per Kelompok Produk")

    weekly_trend = (
        df_filtered.groupby(["minggu_num", "periode_minggu", "grup_produk"], as_index=False)
        .agg(
            frekuensi_transaksi=("transaction_id", "nunique"),
            unit_mingguan=("qty", "sum"),
            omzet_mingguan=("total_harga", "sum"),
        )
        .sort_values(by=["minggu_num", "grup_produk"])
    )

    kategori_summary = (
        df_filtered.groupby("grup_produk", as_index=False)
        .agg(
            jumlah_transaksi=("transaction_id", "nunique"),
            unit_terjual=("qty", "sum"),
            total_omzet=("total_harga", "sum"),
        )
        .sort_values(by="total_omzet", ascending=False)
    )
    kategori_summary["kontribusi_omzet_%"] = (
        kategori_summary["total_omzet"] / kategori_summary["total_omzet"].sum() * 100
    ).round(2)

    col_w1, col_w2 = st.columns([1.6, 1.1])
    with col_w1:
        fig_wk, ax_wk = plt.subplots(figsize=(8.5, 4.3))
        sns.lineplot(
            data=weekly_trend,
            x="periode_minggu",
            y="omzet_mingguan",
            hue="grup_produk",
            marker="o",
            linewidth=2.3,
            ax=ax_wk,
        )
        ax_wk.set_title("Tren Omzet Mingguan per Kelompok Produk (*Minggu 5 = 3 Hari)")
        ax_wk.set_xlabel("Periode Mingguan")
        ax_wk.set_ylabel("Omzet Mingguan (Rp)")
        ax_wk.tick_params(axis="x", rotation=12)
        st.pyplot(fig_wk, width="stretch")
        plt.close(fig_wk)

    with col_w2:
        st.markdown("**Ringkasan Kontribusi Kelompok Produk**")
        kat_disp = kategori_summary.copy()
        kat_disp["total_omzet"] = kat_disp["total_omzet"].apply(format_rp)
        st.dataframe(kat_disp, width="stretch", hide_index=True)

# -------------------- TAB 2: Q2 & SLOW-MOVING Q4 --------------------
with tab2:
    st.subheader("1. Top 5 Menu Unggulan (Coffee vs. Non-Coffee)")
    st.caption(
        "Rekomendasi menu terlaris untuk ditampilkan sebagai Featured Menu di halaman beranda katalog digital."
    )

    df_coffee = df_filtered[df_filtered["Coffee"] == 1]
    df_non_coffee = df_filtered[df_filtered["Non_Coffee"] == 1]

    col_m1, col_m2 = st.columns(2)

    with col_m1:
        st.markdown("#### ☕ Top 5 Kategori Coffee")
        if df_coffee.empty:
            st.info("Tidak ada data kategori Coffee pada filter saat ini.")
        else:
            omzet_c = df_coffee["total_harga"].sum()
            top_coffee = (
                df_coffee.groupby(["title", "category", "price"], as_index=False)
                .agg(
                    unit_terjual=("qty", "sum"),
                    total_omzet=("total_harga", "sum"),
                    rating=("rating_skala_5", "mean"),
                )
                .sort_values(by=["unit_terjual", "total_omzet"], ascending=False)
                .head(5)
            )
            top_coffee["kontribusi_%"] = (
                top_coffee["total_omzet"] / omzet_c * 100
            ).round(2)
            top_coffee["rating"] = top_coffee["rating"].round(2)

            fig_c, ax_c = plt.subplots(figsize=(7, 3.8))
            sns.barplot(
                data=top_coffee,
                x="unit_terjual",
                y="title",
                hue="title",
                palette="copper",
                legend=False,
                ax=ax_c,
            )
            ax_c.set_xlabel("Jumlah Terjual (Unit)")
            ax_c.set_ylabel("")
            ax_c.set_xlim(0, top_coffee["unit_terjual"].max() * 1.2)
            for container in ax_c.containers:
                ax_c.bar_label(container, padding=4, fmt="%d unit")
            st.pyplot(fig_c, width="stretch")
            plt.close(fig_c)

            tc_disp = top_coffee.copy()
            tc_disp["price"] = tc_disp["price"].apply(format_rp)
            tc_disp["total_omzet"] = tc_disp["total_omzet"].apply(format_rp)
            st.dataframe(tc_disp, width="stretch", hide_index=True)

    with col_m2:
        st.markdown("#### 🧋 Top 5 Kategori Non-Coffee")
        if df_non_coffee.empty:
            st.info("Tidak ada data kategori Non-Coffee pada filter saat ini.")
        else:
            omzet_nc = df_non_coffee["total_harga"].sum()
            top_non_coffee = (
                df_non_coffee.groupby(["title", "category", "price"], as_index=False)
                .agg(
                    unit_terjual=("qty", "sum"),
                    total_omzet=("total_harga", "sum"),
                    rating=("rating_skala_5", "mean"),
                )
                .sort_values(by=["unit_terjual", "total_omzet"], ascending=False)
                .head(5)
            )
            top_non_coffee["kontribusi_%"] = (
                top_non_coffee["total_omzet"] / omzet_nc * 100
            ).round(2)
            top_non_coffee["rating"] = top_non_coffee["rating"].round(2)

            fig_nc, ax_nc = plt.subplots(figsize=(7, 3.8))
            sns.barplot(
                data=top_non_coffee,
                x="unit_terjual",
                y="title",
                hue="title",
                palette="crest",
                legend=False,
                ax=ax_nc,
            )
            ax_nc.set_xlabel("Jumlah Terjual (Unit)")
            ax_nc.set_ylabel("")
            ax_nc.set_xlim(0, top_non_coffee["unit_terjual"].max() * 1.2)
            for container in ax_nc.containers:
                ax_nc.bar_label(container, padding=4, fmt="%d unit")
            st.pyplot(fig_nc, width="stretch")
            plt.close(fig_nc)

            tnc_disp = top_non_coffee.copy()
            tnc_disp["price"] = tnc_disp["price"].apply(format_rp)
            tnc_disp["total_omzet"] = tnc_disp["total_omzet"].apply(format_rp)
            st.dataframe(tnc_disp, width="stretch", hide_index=True)

    st.markdown("---")
    st.subheader("2. Evaluasi 10 Slow-Moving Items (Kontribusi Terendah)")

    item_perf = df_filtered.groupby(
        ["item_id", "title", "grup_produk", "price"], as_index=False
    ).agg(
        jumlah_transaksi=("transaction_id", "nunique"),
        unit_terjual=("qty", "sum"),
        total_omzet=("total_harga", "sum"),
        rata_rata_rating=("rating_skala_5", "mean"),
    )
    item_perf["kontribusi_trx_%"] = (
        item_perf["jumlah_transaksi"] / total_trx * 100
    ).round(2)
    item_perf["rata_rata_rating"] = item_perf["rata_rata_rating"].round(2)

    def rekomendasi_item(rating: float) -> str:
        if rating < 4.0:
            return "Evaluasi Resep / Hapus (< 4.0)"
        elif rating >= 4.4:
            return "Hidden Gem — Promosikan (>= 4.4)"
        return "Pertahankan & Pantau"

    item_perf["tindak_lanjut"] = item_perf["rata_rata_rating"].apply(rekomendasi_item)
    slow_moving = item_perf.sort_values(
        by=["unit_terjual", "total_omzet"], ascending=[True, True]
    ).head(10)

    col_sm1, col_sm2 = st.columns([1.2, 1.5])
    with col_sm1:
        fig_sm, ax_sm = plt.subplots(figsize=(7, 4.3))
        sns.barplot(
            data=slow_moving,
            x="unit_terjual",
            y="title",
            hue="title",
            palette="Reds_r",
            legend=False,
            ax=ax_sm,
        )
        ax_sm.set_title("10 Item Menu dengan Volume Terendah")
        ax_sm.set_xlabel("Jumlah Terjual (Unit)")
        ax_sm.set_ylabel("")
        ax_sm.set_xlim(0, slow_moving["unit_terjual"].max() * 1.25)
        for container in ax_sm.containers:
            ax_sm.bar_label(container, padding=4, fmt="%d unit")
        st.pyplot(fig_sm, width="stretch")
        plt.close(fig_sm)

    with col_sm2:
        st.markdown("**Klasifikasi Tindak Lanjut Berdasarkan Rating Pelanggan**")
        sm_disp = slow_moving[
            [
                "title",
                "grup_produk",
                "price",
                "unit_terjual",
                "kontribusi_trx_%",
                "rata_rata_rating",
                "tindak_lanjut",
            ]
        ].copy()
        sm_disp["price"] = sm_disp["price"].apply(format_rp)
        st.dataframe(sm_disp, width="stretch", hide_index=True)

# -------------------- TAB 3: Q3 & Q5 --------------------
with tab3:
    st.subheader("1. Strategi Upselling & Bundling Topping (Attach Rate)")

    trx_summary = df_filtered.groupby("transaction_id", as_index=False).agg(
        ada_coffee=("is_coffee_main", "any"),
        ada_non_coffee=("is_non_coffee_main", "any"),
        ada_minuman=("is_main_drink", "any"),
        ada_addon=("is_addon", "any"),
    )

    trx_minuman = trx_summary[trx_summary["ada_minuman"]]
    trx_coffee = trx_summary[trx_summary["ada_coffee"]]
    trx_non_coffee = trx_summary[trx_summary["ada_non_coffee"]]

    rate_all = (
        (trx_minuman["ada_addon"].sum() / len(trx_minuman) * 100)
        if len(trx_minuman) > 0
        else 0.0
    )
    rate_coffee = (
        (trx_coffee["ada_addon"].sum() / len(trx_coffee) * 100)
        if len(trx_coffee) > 0
        else 0.0
    )
    rate_non_coffee = (
        (trx_non_coffee["ada_addon"].sum() / len(trx_non_coffee) * 100)
        if len(trx_non_coffee) > 0
        else 0.0
    )

    attach_df = pd.DataFrame(
        {
            "Segmen Transaksi": ["Seluruh Minuman", "Minuman Coffee", "Minuman Non-Coffee"],
            "Total Transaksi": [len(trx_minuman), len(trx_coffee), len(trx_non_coffee)],
            "Transaksi + Topping": [
                int(trx_minuman["ada_addon"].sum()),
                int(trx_coffee["ada_addon"].sum()),
                int(trx_non_coffee["ada_addon"].sum()),
            ],
            "Attach Rate (%)": [
                round(rate_all, 2),
                round(rate_coffee, 2),
                round(rate_non_coffee, 2),
            ],
        }
    )

    col_b1, col_b2 = st.columns([1.1, 1.5])
    with col_b1:
        fig_att, ax_att = plt.subplots(figsize=(6.5, 4))
        sns.barplot(
            data=attach_df,
            x="Segmen Transaksi",
            y="Attach Rate (%)",
            hue="Segmen Transaksi",
            palette="Blues_d",
            legend=False,
            ax=ax_att,
        )
        ax_att.set_title("Persentase Transaksi Minuman dengan Topping (%)")
        ax_att.set_xlabel("")
        ax_att.set_ylabel("Attach Rate (%)")
        ax_att.set_ylim(0, max(attach_df["Attach Rate (%)"].max() * 1.3, 1.0))
        for container in ax_att.containers:
            ax_att.bar_label(container, padding=4, fmt="%.2f%%")
        st.pyplot(fig_att, width="stretch")
        plt.close(fig_att)
        st.dataframe(attach_df, width="stretch", hide_index=True)

    with col_b2:
        df_main_u = (
            df_filtered[df_filtered["is_main_drink"]][["transaction_id", "title"]]
            .drop_duplicates()
            .rename(columns={"title": "menu_utama"})
        )
        df_addon_u = (
            df_filtered[df_filtered["is_addon"]][["transaction_id", "title"]]
            .drop_duplicates()
            .rename(columns={"title": "topping"})
        )
        pairs = pd.merge(df_main_u, df_addon_u, on="transaction_id")

        if pairs.empty:
            st.info(
                "Tidak ditemukan kombinasi minuman utama dan topping secara bersamaan "
                "pada filter saat ini. Pastikan 'Topping/Addon' ikut dicentang pada filter."
            )
        else:
            top_pairs = (
                pairs.groupby(["menu_utama", "topping"], as_index=False)
                .size()
                .rename(columns={"size": "frekuensi_bersamaan"})
                .sort_values(by="frekuensi_bersamaan", ascending=False)
                .head(10)
            )
            top_pairs["pasangan_bundling"] = (
                top_pairs["menu_utama"] + " + " + top_pairs["topping"]
            )

            fig_pr, ax_pr = plt.subplots(figsize=(8, 4.6))
            sns.barplot(
                data=top_pairs,
                x="frekuensi_bersamaan",
                y="pasangan_bundling",
                hue="pasangan_bundling",
                palette="flare",
                legend=False,
                ax=ax_pr,
            )
            ax_pr.set_title("Top 10 Pasangan Menu Utama & Topping Terpopuler")
            ax_pr.set_xlabel("Frekuensi Pembelian Bersamaan (Transaksi)")
            ax_pr.set_ylabel("")
            ax_pr.set_xlim(0, top_pairs["frekuensi_bersamaan"].max() * 1.25)
            for container in ax_pr.containers:
                ax_pr.bar_label(container, padding=4, fmt="%d trx")
            st.pyplot(fig_pr, width="stretch")
            plt.close(fig_pr)

    st.markdown("---")
    st.subheader("2. Perbandingan Average Order Value (AOV) & Basket Size per Sesi")

    aov_per_trx = df_filtered.groupby(
        ["transaction_id", "segmen_waktu"], as_index=False
    ).agg(
        nilai_transaksi=("total_harga", "sum"),
        jumlah_item=("qty", "sum"),
    )
    aov_per_trx["is_multi_item"] = aov_per_trx["jumlah_item"] > 1

    aov_summary = (
        aov_per_trx.groupby("segmen_waktu", as_index=False)
        .agg(
            total_transaksi=("transaction_id", "nunique"),
            total_omzet=("nilai_transaksi", "sum"),
            rata_rata_aov=("nilai_transaksi", "mean"),
            median_aov=("nilai_transaksi", "median"),
            rata_rata_item=("jumlah_item", "mean"),
            persen_multi_item=("is_multi_item", lambda x: x.mean() * 100),
        )
        .sort_values(by="segmen_waktu")
    )

    aov_summary["rata_rata_aov"] = aov_summary["rata_rata_aov"].round(0).astype(int)
    aov_summary["median_aov"] = aov_summary["median_aov"].round(0).astype(int)
    aov_summary["rata_rata_item"] = aov_summary["rata_rata_item"].round(2)
    aov_summary["persen_multi_item"] = aov_summary["persen_multi_item"].round(2)

    fig_aov, axes_aov = plt.subplots(1, 3, figsize=(15, 4.2))

    sns.barplot(
        data=aov_summary,
        x="segmen_waktu",
        y="rata_rata_aov",
        hue="segmen_waktu",
        palette="viridis",
        legend=False,
        ax=axes_aov[0],
    )
    axes_aov[0].set_title("Rata-Rata Nilai Belanja (AOV)")
    axes_aov[0].set_xlabel("Segmen Waktu")
    axes_aov[0].set_ylabel("Rata-Rata Belanja (Rp)")
    axes_aov[0].set_ylim(0, aov_summary["rata_rata_aov"].max() * 1.25)
    for container in axes_aov[0].containers:
        axes_aov[0].bar_label(container, padding=4, fmt="Rp%d")

    sns.barplot(
        data=aov_summary,
        x="segmen_waktu",
        y="rata_rata_item",
        hue="segmen_waktu",
        palette="magma",
        legend=False,
        ax=axes_aov[1],
    )
    axes_aov[1].set_title("Rata-Rata Item per Transaksi")
    axes_aov[1].set_xlabel("Segmen Waktu")
    axes_aov[1].set_ylabel("Rata-Rata Item (Unit)")
    axes_aov[1].set_ylim(0, aov_summary["rata_rata_item"].max() * 1.25)
    for container in axes_aov[1].containers:
        axes_aov[1].bar_label(container, padding=4, fmt="%.2f unit")

    sns.barplot(
        data=aov_summary,
        x="segmen_waktu",
        y="persen_multi_item",
        hue="segmen_waktu",
        palette="crest",
        legend=False,
        ax=axes_aov[2],
    )
    axes_aov[2].set_title("Proporsi Pembelian Ganda (>1 Item)")
    axes_aov[2].set_xlabel("Segmen Waktu")
    axes_aov[2].set_ylabel("Persentase Transaksi (%)")
    axes_aov[2].set_ylim(0, max(aov_summary["persen_multi_item"].max() * 1.25, 1.0))
    for container in axes_aov[2].containers:
        axes_aov[2].bar_label(container, padding=4, fmt="%.2f%%")

    plt.tight_layout()
    st.pyplot(fig_aov, width="stretch")
    plt.close(fig_aov)

    aov_disp = aov_summary.copy()
    aov_disp["total_omzet"] = aov_disp["total_omzet"].apply(format_rp)
    aov_disp["rata_rata_aov"] = aov_disp["rata_rata_aov"].apply(format_rp)
    aov_disp["median_aov"] = aov_disp["median_aov"].apply(format_rp)
    st.dataframe(aov_disp, width="stretch", hide_index=True)

# -------------------- TAB 4: REKOMENDASI & EKSPOR --------------------
with tab4:
    st.subheader("Ringkasan Rekomendasi Bisnis untuk Coffee Stand")
    st.markdown(
        """
        1. **Penjadwalan Barista & Persiapan Stok (*Peak Hours*):** Selesaikan *prep* bahan baku utama (es batu, susu, gula aren, dan *base* espresso) minimal 30–60 menit sebelum **pukul 14.00 WITA** dan **pukul 16.00–21.00 WITA** guna mencegah antrean menumpuk.
        2. **Kurasi *Featured Menu* di Website Katalog:** Tempatkan produk unggulan seperti **Japanese**, **Coffee Mocha**, **Cappucino**, **Kopi Susu Caramel** (segmen *Coffee*) serta **Green Tea**, **Choco Banana**, **Choco Hazelnut**, dan **Lychee Mojito** (segmen *Non-Coffee*) pada etalase teratas halaman beranda.
        3. **Promo *Bundling* Berbasis *Extra Ice Cream*:** Manfaatkan dominasi *Extra Ice Cream* sebagai paket *bundling* minuman + *topping* dan tambahkan pengingat *upsell* otomatis di sistem kasir untuk meningkatkan *attach rate* dari angka **3,51%**.
        4. **Penyederhanaan Menu *Slow-Moving*:** Evaluasi menu makanan berat ber-rating rendah seperti *Nasi Goreng Biasa* (rating 3,69) agar stok lebih efisien, sambil mempromosikan ulang menu *hidden gems* ber-rating tinggi seperti *Kopi Susu Pisang* (4,58) dan *Caramel Macchiato* (4,55).
        5. **Promo *Buy More* Sesi Sore–Malam:** Luncurkan paket **2 Minuman + 1 Snack** khusus pukul **15.00 WITA ke atas** karena 87,75% transaksi pada sesi sore–malam baru membeli 1 item (AOV Rp20.934 vs. Rp23.441 pada sesi pagi–siang).
        """
    )

    st.markdown("---")
    st.subheader("Pratinjau & Unduh Data Terfilter")
    kolom_tampil = [
        "transaction_id",
        "waktu_wita",
        "tipe_hari",
        "segmen_waktu",
        "grup_produk",
        "title",
        "category",
        "qty",
        "price",
        "total_harga",
        "rating_skala_5",
    ]
    st.dataframe(df_filtered[kolom_tampil].head(100), width="stretch", hide_index=True)

    csv_bytes = df_filtered[kolom_tampil].to_csv(index=False).encode("utf-8-sig")
    st.download_button(
        label="📥 Unduh Data Transaksi Terfilter (CSV)",
        data=csv_bytes,
        file_name="coffee_stand_filtered_sales.csv",
        mime="text/csv",
    )