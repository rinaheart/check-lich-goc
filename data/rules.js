// Auto-generated from config/rules.json
window.HK2_RULES = {
  "teachers": [
    "Duy",
    "Hòa",
    "Lài",
    "Nhàn"
  ],
  "defaultActiveTeachers": [
    "Duy",
    "Hòa",
    "Lài",
    "Nhàn"
  ],
  "colors": {
    "Duy": {
      "hex": "#FFFF00",
      "argb": "FFFFFF00",
      "fontHex": "#111827",
      "fontArgb": "FF111827",
      "label": "Vàng"
    },
    "Hòa": {
      "hex": "#FF99CC",
      "argb": "FFFF99CC",
      "fontHex": "#111827",
      "fontArgb": "FF111827",
      "label": "Hồng"
    },
    "Lài": {
      "hex": "#99FF33",
      "argb": "FF99FF33",
      "fontHex": "#111827",
      "fontArgb": "FF111827",
      "label": "Xanh lá"
    },
    "Nhàn": {
      "hex": "#CCFFFF",
      "argb": "FFCCFFFF",
      "fontHex": "#111827",
      "fontArgb": "FF111827",
      "label": "Xanh ngọc"
    },
    "CONFLICT": {
      "hex": "#FF0000",
      "argb": "FFFF0000",
      "fontHex": "#FFFFFF",
      "fontArgb": "FFFFFFFF",
      "label": "Đỏ (Trùng lịch)"
    },
    "AFTER_HOURS": {
      "hex": "#B8D8FF",
      "argb": "FFB8D8FF",
      "fontHex": "#0F172A",
      "fontArgb": "FF0F172A",
      "label": "Xanh lam nhạt (Ngoài giờ: DS 14A, DS 15A)"
    },
    "Hoang": {
      "hex": "#99CCFF",
      "argb": "FF99CCFF",
      "fontHex": "#0F172A",
      "fontArgb": "FF0F172A",
      "label": "Xanh dương (Hoang)"
    }
  },
  "afterHoursClasses": [
    "DS 14A",
    "DS 15A"
  ],
  "ignoreSubjects": [
    "CONG TAC KHAC",
    "TTCĐ"
  ],
  "preTtcdSubjects": [
    "CSSK cộng đồng",
    "QLHS & CSSKSSCĐ"
  ],
  "firstWeeksTheoryRules": [
    {
      "subject": "CSSK cộng đồng",
      "classPattern": "^ĐD 19[A-G]$",
      "maxFirstWeeks": 2,
      "note": "Học lý thuyết 2 tuần đầu (từ tuần 3 có lịch TH/TT)"
    }
  ],
  "weekFixes": {
    "36-33": "26-33"
  },
  "swapOptions": {
    "allowSat": false,
    "allowSun": false
  },
  "classPrefixes": [
    [
      "CHĂM SÓC SẮC ĐẸP",
      "CSSĐ"
    ],
    [
      "ĐIỀU DƯỠNG",
      "ĐD"
    ],
    [
      "DƯỢC SĨ",
      "DS"
    ],
    [
      "DƯỢC",
      "DS"
    ],
    [
      "HỘ SINH",
      "HS"
    ],
    [
      "XÉT NGHIỆM",
      "XN"
    ],
    [
      "Y HỌC CỔ TRUYỀN",
      "YHCT"
    ],
    [
      "YHCT",
      "YHCT"
    ]
  ],
  "subjectRules": [
    {
      "id": "th-nckh",
      "canonical": "Thực hành NCKH",
      "matchType": "contains",
      "patterns": [
        "NCKH"
      ],
      "requiresGroup": false
    },
    {
      "id": "cong-dong",
      "canonical": "CSSK cộng đồng",
      "matchType": "contains",
      "patterns": [
        "Cộng đồng"
      ],
      "requiresGroup": false
    },
    {
      "id": "qlhs-lt",
      "canonical": "QLHS & CSSKSSCĐ",
      "matchType": "startsWith",
      "patterns": [
        "QLHS"
      ],
      "excludeStartsWith": [
        "TH QLHS",
        "TH\nQLHS"
      ],
      "requiresGroup": false
    },
    {
      "id": "gdsk-thdd-th",
      "canonicalPrefix": "GT, GDSK và THĐD (TH)-",
      "matchType": "startsWithAndContains",
      "startsWith": [
        "TH "
      ],
      "contains": [
        "GDSK"
      ],
      "requiresGroup": true
    },
    {
      "id": "gdsk-thdd-lt",
      "canonical": "GT, GDSK và TH điều dưỡng",
      "matchType": "containsAll",
      "patterns": [
        "GDSK",
        "THĐD"
      ],
      "altPatterns": [
        "GDSK",
        "THDD"
      ],
      "excludeStartsWith": [
        "TH "
      ],
      "requiresGroup": false
    },
    {
      "id": "giao-tiep-gdsk",
      "canonical": "Giao tiếp và GDSK",
      "matchType": "contains",
      "patterns": [
        "Giao tiếp và GDSK"
      ],
      "requiresGroup": false
    },
    {
      "id": "skmt-vs",
      "canonical": "SKMT - Vệ sinh",
      "matchType": "exactOrPrefix",
      "patterns": [
        "SKMT-VS",
        "SKMT - VS",
        "SKMT - Vệ sinh"
      ],
      "requiresGroup": false
    },
    {
      "id": "qdpl-cssd",
      "canonical": "QĐPL và ĐĐNN CSSĐ",
      "matchType": "containsAll",
      "patterns": [
        "QĐPL",
        "CSSĐ"
      ],
      "requiresGroup": false
    },
    {
      "id": "y-duc-yhct",
      "canonical": "Y đức và PLTCYT",
      "matchType": "contains",
      "patterns": [
        "Y đức"
      ],
      "requiresGroup": false
    },
    {
      "id": "khtn",
      "canonical": "Khoa học tự nhiên (Toán-Lý-Hóa-Sinh)",
      "matchType": "contains",
      "patterns": [
        "KHTN",
        "Khoa học tự nhiên"
      ],
      "requiresGroup": false
    }
  ],
  "sessionSplits": [
    {
      "id": "qlhs-hs13-duy-last4",
      "enabled": true,
      "teacher": "Duy",
      "subject": "QLHS & CSSKSSCĐ",
      "classNorm": "HS 13",
      "mode": "last_n",
      "count": 4,
      "note": "Duy chỉ dạy 4 buổi sau"
    }
  ],
  "extraTeachers": [
    "Hoang"
  ],
  "extraAssignments": [
    {
      "teacher": "Hoang",
      "subject": "Thực hành NCKH",
      "classRaw": "DS 14E",
      "classNorm": "DS 14E",
      "lt": 15,
      "th": 30,
      "total": 45,
      "note": "Ưu tiên 1: trước TTTN W34-43 & Thi HK2 W32-33"
    },
    {
      "teacher": "Hoang",
      "subject": "Thực hành NCKH",
      "classRaw": "DS 14F",
      "classNorm": "DS 14F",
      "lt": 15,
      "th": 30,
      "total": 45,
      "note": "Ưu tiên 1: trước TTTN W34-43 & Thi HK2 W32-33"
    },
    {
      "teacher": "Hoang",
      "subject": "Khoa học tự nhiên (Toán-Lý-Hóa-Sinh)",
      "classRaw": "ĐD 21M",
      "classNorm": "ĐD 21M",
      "lt": 15,
      "th": 0,
      "total": 15,
      "note": "Ưu tiên 2: xếp sau DS 14 (15h/nhóm)"
    },
    {
      "teacher": "Hoang",
      "subject": "Khoa học tự nhiên (Toán-Lý-Hóa-Sinh)",
      "classRaw": "ĐD 21N",
      "classNorm": "ĐD 21N",
      "lt": 15,
      "th": 0,
      "total": 15,
      "note": "Ưu tiên 2: xếp sau DS 14 (15h/nhóm)"
    },
    {
      "teacher": "Hoang",
      "subject": "Khoa học tự nhiên (Toán-Lý-Hóa-Sinh)",
      "classRaw": "ĐD 21O",
      "classNorm": "ĐD 21O",
      "lt": 15,
      "th": 0,
      "total": 15,
      "note": "Ưu tiên 2: xếp sau DS 14 (15h/nhóm)"
    },
    {
      "teacher": "Hoang",
      "subject": "Khoa học tự nhiên (Toán-Lý-Hóa-Sinh)",
      "classRaw": "ĐD 21P",
      "classNorm": "ĐD 21P",
      "lt": 15,
      "th": 0,
      "total": 15,
      "note": "Ưu tiên 2: xếp sau DS 14 (15h/nhóm)"
    }
  ]
};
