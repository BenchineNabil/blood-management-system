# API mapping

| Screen | Endpoint |
|---|---|
| Login | POST /auth/login |
| Donors | GET, POST /donors · GET, PUT /donors/:n · GET /donors/:n/donations |
| Questionnaire | POST /questionnaire/validate |
| Blood bag register | GET, POST /bags |
| Sortie | PATCH /bags/:id/issue |
| Statistics | GET /stats?du=&au= |
| Settings | GET, PUT /settings |
| Dashboard, notifications | GET /bags, /donors, /donations |
