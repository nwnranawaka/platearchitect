"""Generate the two research charts for the Global Nutrition Apps Deep Research report.

Styling follows skills/pdf/typesetting/charts.md:
- top/right spines deleted
- values labeled directly on bars -> grid lines deleted
- no internal chart title (external ReportLab caption is used instead)
- single blue color family (Template 07 Crystal Blue palette)
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.font_manager as fm

fm.fontManager.addfont('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
plt.rcParams['font.sans-serif'] = ['DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False

# Template 07 Crystal Blue family
ACCENT = '#2d7ab3'
LIGHT = '#4da8da'
DARK = '#1a4a7a'
TEXT = '#142840'
MUTED = '#5a7a96'

OUT_DIR = '/home/z/my-project/research/charts'
import os
os.makedirs(OUT_DIR, exist_ok=True)

# ------------------------------------------------------------------
# Chart 1: Diet & nutrition apps market size forecast (Grand View Research)
# ------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(7.0, 3.4), dpi=200, constrained_layout=True)
years = ['2024', '2026 (proj.)', '2030 (proj.)']
values = [2.1, 2.8, 4.6]
colors = [LIGHT, ACCENT, DARK]

bars = ax.bar(years, values, width=0.52, color=colors, edgecolor='none', zorder=3)
for b, v in zip(bars, values):
    ax.text(b.get_x() + b.get_width() / 2, v + 0.12, f'${v:.1f}B',
            ha='center', va='bottom', fontsize=11, fontweight='bold', color=TEXT)

ax.set_ylabel('Market size (USD billions)', fontsize=10, color=MUTED)
ax.set_ylim(0, 5.4)
ax.tick_params(axis='x', labelsize=11, colors=TEXT, length=0)
ax.tick_params(axis='y', labelsize=9, colors=MUTED, length=0)
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)
ax.spines['left'].set_visible(False)
ax.spines['bottom'].set_color('#c0d0e2')
ax.set_yticks([])  # values are labeled -> gridlines and y ticks removed
ax.annotate('CAGR 13.4% (2025-2030)', xy=(2, 4.6), xytext=(1.15, 5.05),
            fontsize=10, color=ACCENT, fontweight='bold',
            arrowprops=dict(arrowstyle='-', color='#c0d0e2', lw=0.8))
fig.savefig(f'{OUT_DIR}/chart_market.png', facecolor='white')
plt.close(fig)

# ------------------------------------------------------------------
# Chart 2: Annual revenue of leading apps (estimates, horizontal bars)
# ------------------------------------------------------------------
fig, ax = plt.subplots(figsize=(7.0, 3.0), dpi=200, constrained_layout=True)
apps = ['Cal AI\n(annualized 2026)', 'MacroFactor\n(run-rate 2026)', 'MyFitnessPal\n(2025)']
rev = [30, 36, 310]
cols = [LIGHT, ACCENT, DARK]

bars = ax.barh(apps, rev, height=0.52, color=cols, edgecolor='none', zorder=3)
for b, v in zip(bars, rev):
    ax.text(v + 6, b.get_y() + b.get_height() / 2, f'${v}M',
            va='center', ha='left', fontsize=11, fontweight='bold', color=TEXT)

ax.set_xlim(0, 365)
ax.set_xlabel('Estimated annual revenue (USD millions)', fontsize=10, color=MUTED)
ax.tick_params(axis='y', labelsize=10, colors=TEXT, length=0)
ax.tick_params(axis='x', labelsize=9, colors=MUTED, length=0)
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)
ax.spines['bottom'].set_color('#c0d0e2')
ax.spines['left'].set_visible(False)
ax.set_xticks([0, 100, 200, 300])
ax.grid(False)
fig.savefig(f'{OUT_DIR}/chart_revenue.png', facecolor='white')
plt.close(fig)

print('Charts generated:', os.listdir(OUT_DIR))
