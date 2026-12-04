import sys
import json
import io
import base64
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

def fig_to_base64(fig, bg_color):
    buf = io.BytesIO()
    fig.savefig(buf, format='png', dpi=150, bbox_inches='tight', facecolor=bg_color, edgecolor='none')
    plt.close(fig)
    buf.seek(0)
    return "data:image/png;base64," + base64.b64encode(buf.read()).decode('utf-8')

def main():
    raw = sys.stdin.read()
    payload = json.loads(raw) if raw.strip() else {}
    theme = payload.get('theme', 'dark')
    is_dark = (theme != 'light')

    bg_color = '#121215' if is_dark else '#ffffff'
    panel_color = '#18181b' if is_dark else '#f8fafc'
    text_color = '#f4f4f5' if is_dark else '#0f172a'
    muted_color = '#a1a1aa' if is_dark else '#64748b'
    grid_color = '#27272a' if is_dark else '#e2e8f0'

    sns.set_theme(
        style='whitegrid',
        rc={
            'axes.facecolor': panel_color,
            'figure.facecolor': bg_color,
            'axes.edgecolor': grid_color,
            'grid.color': grid_color,
            'grid.linestyle': '--',
            'grid.alpha': 0.55,
            'text.color': text_color,
            'axes.labelcolor': muted_color,
            'xtick.color': muted_color,
            'ytick.color': muted_color,
            'font.sans-serif': ['DejaVu Sans', 'Arial', 'sans-serif'],
        }
    )

    charts = {}

    # 1. Category Enrollments & Courses Grouped Barplot (Seaborn barplot)
    cat_data = payload.get('categoryDistribution', [])
    if not cat_data:
        cat_data = [{'category': 'General', 'enrollments': 0, 'courses': 0}]

    rows = []
    for item in cat_data:
        cat_label = str(item.get('category', 'Other'))
        rows.append({'Category': cat_label, 'Metric': 'Enrollments', 'Count': int(item.get('enrollments', 0))})
        rows.append({'Category': cat_label, 'Metric': 'Courses (×350)', 'Count': int(item.get('courses', 0)) * 350})
    df_cat = pd.DataFrame(rows)

    fig1, ax1 = plt.subplots(figsize=(7.2, 4.0))
    palette1 = {'Enrollments': '#6366f1', 'Courses (×350)': '#10b981'}
    sns.barplot(data=df_cat, x='Category', y='Count', hue='Metric', palette=palette1, ax=ax1, edgecolor='none')
    ax1.set_title('Enrollments & Course Volume by Track (Seaborn)', fontsize=11.5, fontweight='bold', pad=12, color=text_color)
    ax1.set_xlabel('')
    ax1.set_ylabel('Volume', fontsize=9.5)
    ax1.tick_params(axis='x', labelsize=8.5, rotation=8)
    ax1.legend(frameon=True, facecolor=bg_color, edgecolor=grid_color, fontsize=8.5)
    sns.despine(ax=ax1, top=True, right=True)
    charts['categoryEnrollments'] = fig_to_base64(fig1, bg_color)

    # 2. Top Courses Enrollment Ranking (Horizontal Seaborn barplot)
    courses_list = payload.get('topCourses', [])
    if not courses_list:
        courses_list = [{'title': 'No Courses', 'enrolledCount': 0, 'pricing': 'Free'}]
    df_top = pd.DataFrame(courses_list)

    fig2, ax2 = plt.subplots(figsize=(7.2, 4.0))
    tier_palette = {'Paid (₹50)': '#f59e0b', 'Free (₹0)': '#38bdf8'}
    sns.barplot(
        data=df_top,
        y='title',
        x='enrolledCount',
        hue='pricing',
        dodge=False,
        palette=tier_palette,
        ax=ax2,
        edgecolor='none'
    )
    ax2.set_title('Course Enrollment Ranking — Paid (₹50) vs Free (Seaborn)', fontsize=11.5, fontweight='bold', pad=12, color=text_color)
    ax2.set_xlabel('Total Enrolled Learners', fontsize=9.5)
    ax2.set_ylabel('')
    ax2.tick_params(axis='y', labelsize=8.5)
    ax2.legend(title='Tier', frameon=True, facecolor=bg_color, edgecolor=grid_color, fontsize=8, title_fontsize=8.5)
    sns.despine(ax=ax2, top=True, right=True)
    charts['courseRanking'] = fig_to_base64(fig2, bg_color)

    # 3. Monthly Revenue (₹) & Enrollment Growth Dual-Axis Lineplot (Matplotlib + Seaborn)
    monthly = payload.get('monthlyTrends', [])
    if not monthly:
        monthly = [{'month': 'Dec', 'revenue': 0, 'enrollments': 0}]
    df_mon = pd.DataFrame(monthly)

    fig3, ax3 = plt.subplots(figsize=(7.2, 4.0))
    sns.lineplot(
        data=df_mon,
        x='month',
        y='revenue',
        marker='o',
        markersize=7,
        linewidth=2.8,
        color='#10b981',
        ax=ax3,
        label='Revenue (₹)'
    )
    ax3.fill_between(range(len(df_mon)), df_mon['revenue'], color='#10b981', alpha=0.18)
    for idx, val in enumerate(df_mon['revenue']):
        ax3.annotate(
            f"₹{int(val)}",
            (idx, val),
            textcoords="offset points",
            xytext=(0, 7),
            ha='center',
            fontsize=8,
            fontweight='bold',
            color='#10b981'
        )
    max_rev = max(float(df_mon['revenue'].max() or 0), 100.0)
    ax3.set_ylim(0, max_rev * 1.28)
    ax3.set_title('6-Month Revenue (₹) & Enrollment Trend (Matplotlib + SNS)', fontsize=11.5, fontweight='bold', pad=12, color=text_color)
    ax3.set_xlabel('Month', fontsize=9.5)
    ax3.set_ylabel('Revenue (₹)', fontsize=9.5, color='#10b981')

    ax3_twin = ax3.twinx()
    ax3_twin.grid(False)
    ax3_twin.plot(
        range(len(df_mon)),
        df_mon['enrollments'],
        marker='s',
        linestyle='--',
        linewidth=2.0,
        color='#8b5cf6',
        label='New Enrollments'
    )
    ax3_twin.set_ylabel('Enrollments', fontsize=9.5, color='#8b5cf6')
    ax3_twin.tick_params(axis='y', colors='#8b5cf6')
    for spine in ['top']:
        ax3.spines[spine].set_visible(False)
        ax3_twin.spines[spine].set_visible(False)
    charts['revenueTrend'] = fig_to_base64(fig3, bg_color)

    # 4. Structured 2-Subfigure Summary: Role Breakdown Donut (Matplotlib) + Completion KDE/Hist (Seaborn)
    fig4, (ax4a, ax4b) = plt.subplots(1, 2, figsize=(7.2, 4.0))
    role_counts = payload.get('roleBreakdown', {'Students': 3, 'Instructors': 2, 'Admins': 1})
    labels = list(role_counts.keys())
    sizes = [max(0, int(v)) for v in role_counts.values()]
    if sum(sizes) == 0:
        sizes = [1, 0, 0]
    colors = ['#6366f1', '#ec4899', '#10b981']
    wedges, texts, autotexts = ax4a.pie(
        sizes,
        labels=labels,
        autopct='%1.0f%%',
        startangle=140,
        colors=colors[:len(labels)],
        pctdistance=0.75,
        textprops={'color': text_color, 'fontsize': 8.5}
    )
    centre_circle = plt.Circle((0, 0), 0.52, fc=panel_color)
    ax4a.add_artist(centre_circle)
    ax4a.set_title('User Role Distribution', fontsize=10.5, fontweight='bold', color=text_color)

    completions = payload.get('completionScores', [20, 50, 50, 100, 100, 100])
    if not completions:
        completions = [0]
    sns.histplot(completions, bins=5, kde=len(set(completions)) > 1, color='#6366f1', ax=ax4b, edgecolor=grid_color)
    ax4b.set_title('Completion % Distribution (SNS)', fontsize=10.5, fontweight='bold', color=text_color)
    ax4b.set_xlabel('Completion %', fontsize=8.5)
    ax4b.set_ylabel('Enrollments', fontsize=8.5)
    ax4b.set_xlim(0, 105)
    sns.despine(ax=ax4b, top=True, right=True)

    fig4.tight_layout(pad=1.6)
    charts['platformDistribution'] = fig_to_base64(fig4, bg_color)

    sys.stdout.write(json.dumps({'success': True, 'charts': charts}))

if __name__ == '__main__':
    main()
