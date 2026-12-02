# Sistem KPI SKPG (Kajian Pengesanan Graduan)

A web system for tracking graduate tracer study (SKPG) KPIs by program and cohort year.
Built with plain HTML, CSS and JavaScript – no installation needed.

> **All data in this system is DUMMY data**, randomly generated for demonstration.
> It is not real SKPG data and does not belong to any institution.

## KPIs
| KPI | Formula | Default target |
|-----|---------|----------------|
| Kadar Bekerja Graduan (GE) | Bekerja ÷ (Bekerja + Belum Bekerja) | 85% |
| Kebolehpasaran Graduan (GM) | (Bekerja + Melanjutkan Pengajian + Meningkatkan Kemahiran + Menunggu Penempatan) ÷ Responden | 90% |
| Kadar Respons SKPG | Responden ÷ Jumlah Graduan | 85% |
| Kerja Sepadan Bidang | Bekerja dalam bidang ÷ Bekerja | 70% |
| Gaji Melebihi RM2,000 | Bekerja dengan gaji > RM2,000 ÷ Bekerja | 40% |
| Dapat Kerja ≤ 6 Bulan | Dapat kerja dalam 6 bulan ÷ Bekerja | 75% |

Status: **Capai** (≥ target), **Hampir** (within 5 points), **Tidak capai**.

## Pages
- **Papan Pemuka (Dashboard)** – clean light layout:
  - summary banner (KPIs achieved, headline, KPIs below target) with graduate / respondent / employed counts
  - 6 KPI cards with value, change vs previous year, 5-year sparkline and target bar
  - KPI heatmap by program (click a program to filter the whole dashboard) plus auto highlights
  - GE/GM/response trend 2022–2026, employment status donut, salary range and employment sector
  - **Lokasi pekerjaan map** – where employed graduates work (Sarawak by division, other states, Singapore/Brunei),
    bubble size = number of graduates, with % staying in Sarawak, regional split and top locations.
    Uses Leaflet + OpenStreetMap tiles (needs internet; the list still works offline). Locations are dummy data.
  - Filter by year and program.
- **Analisis AI** – rule-based score, insights and recommended actions.
- **Analisis Program** – employment status × program crosstab with GE/GM per program, all KPIs per program, CSV export.
- **Data Graduan** – graduate records (dummy): filter, search, add, edit, delete, pagination, CSV export.
  KPIs recalculate automatically from these records.
- **Sasaran KPI** – edit KPI targets, institution display name, regenerate dummy data.
- **Laporan** – auto-written KPI report with summary, KPI table, program ranking and recommended actions. Print / save as PDF.

## Programs (8)
DAT, DPM, DSK, DKA, DEE, DTK, DKM, DDT

## How to run
Double-click `index.html`, or run:

```
python -m http.server 8766
```

then open http://localhost:8766

## Notes
- Data is stored in the browser (localStorage). Use **Sasaran KPI → Jana semula data dummy** to reset.
- The same seed number always produces the same dummy data.

## Files
- `index.html` – page shell
- `style.css` – styling (includes print layout for the report)
- `app.js` – dummy data generator, KPI engine, pages and actions
