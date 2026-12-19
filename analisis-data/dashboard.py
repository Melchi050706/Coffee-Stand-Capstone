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

BULAN_ID = {
    1: "Jan",
    2: "Feb",
    3: "Mar",
    4: "Apr",
    5: "Mei",
    6: "Jun",
    7: "Jul",
    8: "Agu",
    9: "Sep",
    10: "Okt",
    11: "Nov",
    12: "Des",
}


def format_rp(nilai: float) -> str:
    return f"Rp{nilai:,.0f}".replace(",", ".")


def format_int(nilai: float) -> str:
    return f"{int(round(nilai)):,}".replace(",", ".")


def format_desimal(nilai: float, digit: int = 2) -> str:
    return f"{nilai:,.{digit}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def format_tgl_singkat(tgl: pd.Timestamp) -> str:
    return f"{tgl.day} {BULAN_ID[tgl.month]}"


def read_clean_csv(source) -> pd.DataFrame:
    df = pd.read_csv(source, sep=None, engine="python", encoding="utf-8-sig")
    if len(df.columns) == 1:
        if hasattr(source, "seek"):
            source.seek(0)
        df = pd.read_csv(source, sep=";", encoding="utf-8-sig")
    df.columns = df.columns.str.strip()
    return df


def prepare_sales_df(df_raw: pd.DataFrame) -> pd.DataFrame:
    df = df_raw.copy()
    df["waktu_wita"] = pd.to_datetime(df["waktu_wita"], dayfirst=True, format="mixed")
    df["tanggal"] = pd.to_datetime(df["tanggal"], dayfirst=True, format="mixed")
    df["jam"] = df["jam"].astype(int)
    df["qty"] = df["qty"].astype(int)
    df["total_harga"] = df["total_harga"].astype(int)
    df["price"] = df["price"].astype(int)
    df["rating_skala_5"] = df["rating_skala_5"].astype(float)
    df["tipe_hari"] = df["tipe_hari"].astype(str).str.strip()
    df["segmen_waktu"] = df["segmen_waktu"].astype(str).str.strip()
    df["nama_hari"] = df["tanggal"].dt.day_name()

    for col in ["Coffee", "Non_Coffee", "Snack", "Addon"]:
        df[col] = df[col].astype(int)

    kondisi_grup = [
        df["Addon"] == 1,
        df["Coffee"] == 1,
        df["Non_Coffee"] == 1,
        df["Snack"] == 1,
    ]
    pilihan_grup = ["Topping/Addon", "Coffee", "Non-Coffee", "Snack"]
    df["grup_produk"] = np.select(kondisi_grup, pilihan_grup, default="Heavy Meal")

    df["is_coffee_main"] = (df["Coffee"] == 1) & (df["Addon"] == 0)
    df["is_non_coffee_main"] = (df["Non_Coffee"] == 1) & (df["Addon"] == 0)
    df["is_main_drink"] = df["is_coffee_main"] | df["is_non_coffee_main"]
    df["is_addon"] = df["Addon"] == 1

    hari_ke = (df["tanggal"] - df["tanggal"].min()).dt.days
    df["minggu_num"] = (hari_ke // 7) + 1
    return df


@st.cache_data
def load_default_data() -> pd.DataFrame:
    df_sales_raw = read_clean_csv(BASE_DIR / "clean_sales.csv")
    return prepare_sales_df(df_sales_raw)


df_sales = load_default_data()
is_custom_data = False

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
            "transaction_id",
            "item_id",
            "waktu_wita",
            "tanggal",
            "jam",
            "tipe_hari",
            "segmen_waktu",
            "qty",
            "total_harga",
            "Coffee",
            "Non_Coffee",
            "Snack",
            "Addon",
            "rating_skala_5",
            "title",
            "category",
            "price",
        }
        kolom_kurang = sorted(kolom_wajib - set(df_uploaded_raw.columns))
        if kolom_kurang:
            st.sidebar.error(
                f"Struktur kolom CSV tidak sesuai (kolom hilang: {', '.join(kolom_kurang)}). "
                "Menggunakan data bawaan."
            )
        else:
            df_sales = prepare_sales_df(df_uploaded_raw)
            is_custom_data = True
            st.sidebar.success(f"Data diperbarui ({format_int(len(df_sales))} baris).")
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

tipe_hari_opsi = ["Semua"] + sorted(df_sales["tipe_hari"].dropna().unique().tolist())
pilih_tipe_hari = st.sidebar.selectbox("Tipe Hari Operasional", tipe_hari_opsi)

segmen_opsi = ["Semua"] + sorted(df_sales["segmen_waktu"].dropna().unique().tolist())
pilih_segmen = st.sidebar.selectbox("Segmen Waktu", segmen_opsi)

semua_grup = ["Non-Coffee", "Coffee", "Heavy Meal", "Snack", "Topping/Addon"]
pilih_grup = st.sidebar.multiselect(
    "Kelompok Produk",
    options=semua_grup,
    default=semua_grup,
)

st.sidebar.markdown("---")
if is_custom_data:
    st.sidebar.caption(
        "**Catatan Dataset:** Menampilkan data dari file CSV yang diunggah "
        f"({format_tgl_singkat(df_sales['tanggal'].min())}–{format_tgl_singkat(df_sales['tanggal'].max())} "
        f"{df_sales['tanggal'].max().year})."
    )
else:
    st.sidebar.caption(
        "**Catatan Dataset:** Data bawaan merupakan **dataset dummy (data sintetis)** "
        "buatan tim Gen AI periode 1–31 Desember 2024 (~30 hari) dan perlu dikalibrasi "
        "ulang dengan log transaksi riil Coffee Stand."
    )

df_filtered = df_sales.copy()

if isinstance(date_range, tuple):
    if len(date_range) == 2:
        start_date, end_date = date_range
        df_filtered = df_filtered[
            (df_filtered["tanggal"].dt.date >= start_date)
            & (df_filtered["tanggal"].dt.date <= end_date)
        ]
    elif len(date_range) == 1:
        start_date = date_range[0]
        df_filtered = df_filtered[df_filtered["tanggal"].dt.date == start_date]
        st.sidebar.info("Pilih tanggal akhir jika ingin melihat rentang beberapa hari.")

if pilih_tipe_hari != "Semua":
    df_filtered = df_filtered[df_filtered["tipe_hari"] == pilih_tipe_hari]

if pilih_segmen != "Semua":
    df_filtered = df_filtered[df_filtered["segmen_waktu"] == pilih_segmen]

if pilih_grup:
    df_filtered = df_filtered[df_filtered["grup_produk"].isin(pilih_grup)]
else:
    df_filtered = df_filtered.iloc[0:0]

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
col2.metric("Total Transaksi Unik", f"{format_int(total_trx)} sesi")
col3.metric("Total Item Terjual", f"{format_int(total_unit)} unit")
col4.metric("Average Order Value (AOV)", format_rp(aov_global))

st.markdown("---")

tab1, tab2, tab3, tab4 = st.tabs(
    [
        "⏰ Jam Sibuk & Tren Waktu (Q1 & Q4)",
        "🏆 Menu Unggulan & Slow-Moving (Q2 & Q4)",
        "🍨 Bundling Topping & AOV (Q3 & Q5)",
        "💡 Rekomendasi & Unduh Data",
    ]
)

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
        .sort_values(by=["total_item", "total_omzet"], ascending=False)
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

    batas_minggu = (
        df_filtered.groupby("minggu_num")["tanggal"]
        .agg(["min", "max"])
        .sort_index()
    )
    label_minggu = {}
    ada_minggu_parsial = False
    for w, r in batas_minggu.iterrows():
        d_min, d_max = r["min"], r["max"]
        hari_cnt = (d_max - d_min).days + 1
        tanda = "*" if hari_cnt < 7 else ""
        if hari_cnt < 7:
            ada_minggu_parsial = True
        if d_min.date() == d_max.date():
            rentang_lbl = format_tgl_singkat(d_min)
        else:
            rentang_lbl = f"{format_tgl_singkat(d_min)}–{format_tgl_singkat(d_max)}"
        label_minggu[w] = f"Minggu {w}{tanda} ({rentang_lbl})"

    urutan_label_minggu = [label_minggu[w] for w in batas_minggu.index]
    df_weekly = df_filtered.copy()
    df_weekly["periode_minggu"] = pd.Categorical(
        df_weekly["minggu_num"].map(label_minggu),
        categories=urutan_label_minggu,
        ordered=True,
    )

    weekly_trend = (
        df_weekly.groupby(
            ["minggu_num", "periode_minggu", "grup_produk"],
            as_index=False,
            observed=True,
        )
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
    total_kat_omzet = kategori_summary["total_omzet"].sum()
    kategori_summary["kontribusi_omzet_%"] = (
        (kategori_summary["total_omzet"] / total_kat_omzet * 100).round(2)
        if total_kat_omzet > 0
        else 0.0
    )

    col_w1, col_w2 = st.columns([1.6, 1.1])
    with col_w1:
        judul_wk = "Tren Omzet Mingguan per Kelompok Produk"
        if ada_minggu_parsial:
            judul_wk += " (* = < 7 Hari)"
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
        ax_wk.set_title(judul_wk)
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

with tab2:
    st.subheader("1. Top 5 Menu Unggulan (Coffee vs. Non-Coffee)")
    st.caption(
        "Rekomendasi menu minuman utama terlaris (tanpa topping/addon) untuk ditampilkan sebagai Featured Menu di halaman beranda katalog digital."
    )

    df_coffee = df_filtered[df_filtered["is_coffee_main"]]
    df_non_coffee = df_filtered[df_filtered["is_non_coffee_main"]]
    top_coffee = pd.DataFrame()
    top_non_coffee = pd.DataFrame()

    col_m1, col_m2 = st.columns(2)

    with col_m1:
        st.markdown("#### ☕ Top 5 Kategori Coffee")
        if df_coffee.empty:
            st.info("Tidak ada data minuman utama Coffee pada filter saat ini.")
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
                (top_coffee["total_omzet"] / omzet_c * 100).round(2)
                if omzet_c > 0
                else 0.0
            )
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
            ax_c.set_xlim(0, max(top_coffee["unit_terjual"].max() * 1.2, 1.0))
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
            st.info("Tidak ada data minuman utama Non-Coffee pada filter saat ini.")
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
                (top_non_coffee["total_omzet"] / omzet_nc * 100).round(2)
                if omzet_nc > 0
                else 0.0
            )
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
            ax_nc.set_xlim(0, max(top_non_coffee["unit_terjual"].max() * 1.2, 1.0))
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
        (item_perf["jumlah_transaksi"] / total_trx * 100).round(2)
        if total_trx > 0
        else 0.0
    )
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
        ax_sm.set_xlim(0, max(slow_moving["unit_terjual"].max() * 1.25, 1.0))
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

with tab3:
    st.subheader("1. Strategi Upselling & Bundling Topping (Attach Rate)")

    if "Topping/Addon" not in pilih_grup:
        st.info(
            "Filter 'Topping/Addon' sedang tidak dicentang di panel kiri, sehingga "
            "Attach Rate dihitung sebagai 0,00%."
        )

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
            "Segmen Transaksi": [
                "Seluruh Minuman",
                "Minuman Coffee",
                "Minuman Non-Coffee",
            ],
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

    top_pairs = pd.DataFrame()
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
            ax_pr.set_xlim(0, max(top_pairs["frekuensi_bersamaan"].max() * 1.25, 1.0))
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
    axes_aov[0].set_ylim(0, max(aov_summary["rata_rata_aov"].max() * 1.25, 1.0))
    for container in axes_aov[0].containers:
        axes_aov[0].bar_label(
            container,
            labels=[format_rp(v) for v in container.datavalues],
            padding=4,
        )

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
    axes_aov[1].set_ylim(0, max(aov_summary["rata_rata_item"].max() * 1.25, 1.0))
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

with tab4:
    st.subheader("Ringkasan Rekomendasi Bisnis untuk Coffee Stand")
    st.caption("Seluruh angka dan daftar menu di bawah diperbarui otomatis mengikuti filter aktif.")

    rekomendasi_list = []

    top_jam_df = top_hours.head(3).sort_values(by="jam")
    daftar_jam = ", ".join(f"**{int(j):02d}.00 WITA**" for j in top_jam_df["jam"])
    jam_omzet_max = top_hours.loc[top_hours["total_omzet"].idxmax()]
    rekomendasi_list.append(
        f"**Penjadwalan Barista & Persiapan Stok (*Peak Hours*):** Selesaikan *prep* bahan baku utama "
        f"(es batu, susu, gula aren, dan *base* espresso) minimal 30–60 menit sebelum jam terpadat "
        f"({daftar_jam}; omzet per jam tertinggi pada **pukul {int(jam_omzet_max['jam']):02d}.00 WITA** "
        f"sebesar **{format_rp(jam_omzet_max['total_omzet'])}**)."
    )

    bagian_menu = []
    if not top_coffee.empty:
        daftar_c = ", ".join(f"**{t}**" for t in top_coffee["title"].head(4))
        bagian_menu.append(f"{daftar_c} (segmen *Coffee*)")
    if not top_non_coffee.empty:
        daftar_nc = ", ".join(f"**{t}**" for t in top_non_coffee["title"].head(4))
        bagian_menu.append(f"{daftar_nc} (segmen *Non-Coffee*)")
    if bagian_menu:
        rekomendasi_list.append(
            f"**Kurasi *Featured Menu* di Website Katalog:** Tempatkan minuman utama terlaris "
            f"{' serta '.join(bagian_menu)} pada etalase teratas halaman beranda."
        )
    else:
        rekomendasi_list.append(
            "**Kurasi *Featured Menu* di Website Katalog:** Aktifkan kelompok produk *Coffee* atau "
            "*Non-Coffee* pada filter untuk menampilkan rekomendasi menu utama terlaris."
        )

    if not top_pairs.empty:
        top_topping = (
            top_pairs.groupby("topping")["frekuensi_bersamaan"].sum().idxmax()
        )
        top_pair_row = top_pairs.iloc[0]
        rekomendasi_list.append(
            f"**Promo *Bundling* Berbasis *{top_topping}*:** Manfaatkan *{top_topping}* "
            f"(pasangan terpopuler: *{top_pair_row['pasangan_bundling']}*, "
            f"{format_int(top_pair_row['frekuensi_bersamaan'])} trx) sebagai paket *bundling* "
            f"dan tambahkan pengingat *upsell* otomatis di kasir untuk mendorong *attach rate* "
            f"dari angka saat ini **{format_desimal(rate_all)}%**."
        )
    else:
        rekomendasi_list.append(
            f"**Promo *Bundling* & *Upselling* Topping:** *Attach rate* minuman saat ini "
            f"**{format_desimal(rate_all)}%**. Pastikan filter *Topping/Addon* aktif untuk "
            "memetakan pasangan *bundling* terpopuler."
        )

    eval_rendah = slow_moving[slow_moving["rata_rata_rating"] < 4.0].sort_values(
        by="rata_rata_rating"
    )
    hidden_gem = slow_moving[slow_moving["rata_rata_rating"] >= 4.4].sort_values(
        by="rata_rata_rating", ascending=False
    )
    detail_sm = []
    if not eval_rendah.empty:
        contoh_rendah = ", ".join(
            f"*{r['title']}* ({format_desimal(r['rata_rata_rating'])})"
            for _, r in eval_rendah.head(2).iterrows()
        )
        detail_sm.append(f"evaluasi menu ber-rating rendah seperti {contoh_rendah}")
    if not hidden_gem.empty:
        contoh_gem = ", ".join(
            f"*{r['title']}* ({format_desimal(r['rata_rata_rating'])})"
            for _, r in hidden_gem.head(2).iterrows()
        )
        detail_sm.append(f"promosikan ulang *hidden gems* seperti {contoh_gem}")
    if detail_sm:
        rekomendasi_list.append(
            f"**Penyederhanaan Menu *Slow-Moving*:** Pertimbangkan untuk {' serta '.join(detail_sm)}."
        )
    else:
        rekomendasi_list.append(
            "**Penyederhanaan Menu *Slow-Moving*:** Tidak ada item *slow-moving* ber-rating ekstrem "
            "(< 4,0 atau ≥ 4,4) pada filter saat ini; pantau konsistensi penjualannya secara berkala."
        )

    if len(aov_summary) >= 2:
        seg_rendah = aov_summary.loc[aov_summary["rata_rata_aov"].idxmin()]
        seg_tinggi = aov_summary.loc[aov_summary["rata_rata_aov"].idxmax()]
        single_item_pct = 100.0 - float(seg_rendah["persen_multi_item"])
        rekomendasi_list.append(
            f"**Promo *Buy More* Sesi {seg_rendah['segmen_waktu']}:** Luncurkan paket bundling "
            f"pada segmen **{seg_rendah['segmen_waktu']}** karena **{format_desimal(single_item_pct)}%** "
            f"transaksi baru membeli 1 item (AOV **{format_rp(seg_rendah['rata_rata_aov'])}** vs. "
            f"**{format_rp(seg_tinggi['rata_rata_aov'])}** pada segmen {seg_tinggi['segmen_waktu']})."
        )
    elif len(aov_summary) == 1:
        seg_tunggal = aov_summary.iloc[0]
        single_item_pct = 100.0 - float(seg_tunggal["persen_multi_item"])
        rekomendasi_list.append(
            f"**Optimasi AOV Sesi {seg_tunggal['segmen_waktu']}:** Segmen ini mencatat AOV "
            f"**{format_rp(seg_tunggal['rata_rata_aov'])}** dengan **{format_desimal(single_item_pct)}%** "
            "transaksi item tunggal; pertimbangkan promo bundling minuman + snack."
        )

    st.markdown("\n".join(f"{i}. {teks}" for i, teks in enumerate(rekomendasi_list, 1)))

    if is_custom_data:
        st.info(
            "**Disclaimer Validasi:** Seluruh metrik di atas dihitung dari file CSV yang diunggah pengguna. "
            "Pastikan kelengkapan pencatatan log transaksi sebelum menetapkan keputusan operasional akhir."
        )
    else:
        st.info(
            "**Disclaimer Validasi:** Seluruh metrik di atas diperoleh dari dataset dummy (data sintetis) "
            "buatan tim Gen AI periode 1–31 Desember 2024 (~30 hari) dan perlu dikalibrasi ulang menggunakan "
            "log transaksi riil Coffee Stand setelah sistem kasir/katalog digital mulai beroperasi."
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
    st.caption(
        f"Menampilkan {format_int(min(len(df_filtered), 100))} dari {format_int(len(df_filtered))} baris terfilter. "
        f"Tombol unduh mengekspor seluruh {format_int(len(df_filtered))} baris."
    )
    st.dataframe(df_filtered[kolom_tampil].head(100), width="stretch", hide_index=True)

    csv_bytes = df_filtered[kolom_tampil].to_csv(index=False).encode("utf-8-sig")
    st.download_button(
        label="📥 Unduh Data Transaksi Terfilter (CSV)",
        data=csv_bytes,
        file_name="coffee_stand_filtered_sales.csv",
        mime="text/csv",
    )