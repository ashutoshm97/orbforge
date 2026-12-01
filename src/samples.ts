import type { DashboardArtifact, SheetArtifact, SlidesArtifact } from './artifact/types.js';

/** Example artifacts (made-up personal-finance data) for demos and tests. */
export const samples: { dashboard: DashboardArtifact; sheet: SheetArtifact; slides: SlidesArtifact } = {
  "dashboard": {
    "type": "dashboard",
    "title": "Portfolio vs S&P 500 \u00b7 YTD 2026",
    "kpis": [
      {
        "label": "Portfolio value",
        "value": "$412,380",
        "delta": "+$38,940 YTD"
      },
      {
        "label": "YTD return",
        "value": "+10.4%",
        "delta": "-1.7 pts vs S&P 500",
        "tone": "neg"
      },
      {
        "label": "Dividends",
        "value": "$6,215",
        "delta": "+18% vs 2025"
      },
      {
        "label": "Cash",
        "value": "$21,600",
        "delta": "5.2% of total",
        "tone": "flat"
      }
    ],
    "charts": [
      {
        "type": "line",
        "title": "Cumulative return",
        "unit": "%",
        "labels": [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov"
        ],
        "series": [
          {
            "name": "Portfolio",
            "values": [
              1.2,
              2.0,
              0.4,
              2.9,
              4.1,
              5.6,
              6.2,
              5.1,
              7.4,
              9.0,
              10.4
            ]
          },
          {
            "name": "S&P 500",
            "values": [
              1.6,
              2.8,
              1.1,
              3.5,
              5.2,
              6.9,
              7.7,
              6.8,
              9.1,
              10.9,
              12.1
            ]
          }
        ]
      },
      {
        "type": "donut",
        "title": "Allocation",
        "unit": "%",
        "labels": [
          "US stocks",
          "Intl stocks",
          "Bonds",
          "Cash"
        ],
        "series": [
          {
            "name": "Weight",
            "values": [
              58,
              17,
              20,
              5
            ]
          }
        ]
      },
      {
        "type": "bar",
        "title": "Contribution to return (pts)",
        "labels": [
          "Tech",
          "Health",
          "Financials",
          "Energy",
          "Bonds"
        ],
        "series": [
          {
            "name": "Contribution",
            "values": [
              5.1,
              1.8,
              1.6,
              -0.6,
              1.1
            ]
          }
        ]
      }
    ]
  },
  "sheet": {
    "type": "sheet",
    "title": "Q1 2027 Budget",
    "filename": "Q1-2027-Budget.xlsx",
    "sheets": [
      {
        "name": "Budget",
        "total": true,
        "columns": [
          {
            "name": "Category"
          },
          {
            "name": "Q4 avg / mo",
            "format": "usd"
          },
          {
            "name": "Q1 target / mo",
            "format": "usd"
          },
          {
            "name": "Change",
            "format": "usd"
          },
          {
            "name": "Change %",
            "format": "pct"
          }
        ],
        "rows": [
          [
            "Housing",
            3200,
            3200,
            0,
            0
          ],
          [
            "Groceries",
            690,
            650,
            -40,
            -0.058
          ],
          [
            "Dining",
            780,
            500,
            -280,
            -0.359
          ],
          [
            "Travel",
            640,
            300,
            -340,
            -0.531
          ],
          [
            "Transport",
            410,
            380,
            -30,
            -0.073
          ],
          [
            "Subscriptions",
            150,
            85,
            -65,
            -0.433
          ],
          [
            "Utilities",
            265,
            260,
            -5,
            -0.019
          ],
          [
            "Savings",
            1940,
            3180,
            1240,
            0.639
          ]
        ]
      },
      {
        "name": "Monthly plan",
        "total": true,
        "columns": [
          {
            "name": "Month"
          },
          {
            "name": "Take-home",
            "format": "usd"
          },
          {
            "name": "Spending",
            "format": "usd"
          },
          {
            "name": "Savings",
            "format": "usd"
          }
        ],
        "rows": [
          [
            "January",
            15900,
            12720,
            3180
          ],
          [
            "February",
            15900,
            12720,
            3180
          ],
          [
            "March",
            15900,
            12720,
            3180
          ]
        ]
      }
    ]
  },
  "slides": {
    "type": "slides",
    "title": "2026 Spending Review",
    "filename": "2026-Spending-Review.pptx",
    "slides": [
      {
        "layout": "title",
        "title": "2026 Spending Review",
        "subtitle": "Chase \u2022\u20224821 and Amex \u2022\u20221007 \u00b7 Jan\u2013Nov 2026"
      },
      {
        "title": "Spending is up 9% year over year",
        "bullets": [
          "$84,120 spent Jan\u2013Nov, vs $77,180 in 2025",
          "Travel and dining drove 71% of the increase",
          "Housing and insurance were flat"
        ],
        "chart": {
          "type": "bar",
          "unit": "$",
          "labels": [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov"
          ],
          "series": [
            {
              "name": "Spending",
              "values": [
                7120,
                6840,
                7410,
                7290,
                7650,
                8230,
                8940,
                7880,
                7176,
                8412,
                7172
              ]
            }
          ]
        }
      },
      {
        "title": "Where the money went",
        "bullets": [
          "Housing is 42% of spending",
          "Travel and dining together: 22%",
          "Subscriptions: $1,640 across 9 services"
        ],
        "chart": {
          "type": "donut",
          "unit": "%",
          "labels": [
            "Housing",
            "Food & dining",
            "Travel",
            "Transport",
            "Other"
          ],
          "series": [
            {
              "name": "Share",
              "values": [
                42,
                14,
                8,
                6,
                30
              ]
            }
          ]
        }
      },
      {
        "title": "Three changes for 2027",
        "bullets": [
          "Cap dining at $500/mo (saves about $3,400/yr)",
          "Cancel 3 unused subscriptions (saves $780/yr)",
          "Move $20k of idle cash to a 4.3% high-yield account"
        ]
      }
    ]
  }
};
