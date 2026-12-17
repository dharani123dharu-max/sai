# Scheme Finder (Tamil Nadu and Central)

Bilingual (English / Tamil) web app. A citizen enters personal details and sees the schemes they qualify for, the exact reasons for the schemes they do not qualify for, and a Have / Missing document checklist. Admins manage the scheme data.

## Pages

- `/` Finder (public, no login)
- `/admin/login` Admin sign-in (email and password, invite-only)
- `/admin` Admin dashboard (list, add via drawer, delete with confirmation)

## Manual test profiles

| Profile | Expected |
|---|---|
| Age 20, income 150000, Female, Student, BC, Tamil Nadu, docs: Aadhaar | 5 eligible (Ayushman Bharat, Naan Mudhalvan, Pudhumai Penn, BC/MBC Scholarship, PM Awas Gramin), 12 not eligible |
| Age 65, income 60000, Male, Retired / senior citizen, SC, Tamil Nadu | Old age pensions, health insurance, housing eligible |
| Age 40, income 90000, Male, Farmer, OC, Other state | PM-KISAN, Kisan Credit Card eligible; Tamil Nadu schemes show the state reason |
| Age 130 or income -5 | Blocked with a range error |

All scheme data is sample data. Confirm on the official website before applying.
