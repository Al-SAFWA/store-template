# Before vs after

Source: `results-before.jsonl` / `results-after.jsonl`. Backend B both times.

| metric | before | after |
|---|---|---|
| pass | 34 | 35 |
| fail | 2 | 1 |
| blocked | 0 | 0 |
| not-tested | 0 | 0 |
| catalog pass rate | 34/36 = 94.4% | 35/36 = 97.2% |
| duration | 171622 ms | 171205 ms |

## Ids that changed

| id | before | after | notes |
|---|---|---|---|
| OWN-STORENAME-009 | fail | pass | typed `متجر التجربة`; hydrate no longer rewrites to `المتجر` |
| OWN-STORENAME-007 | fail | fail | HTML string persisted in the input; test still requires it not to contain `<img` |

All other catalog ids stayed pass (login, Test modal, 10 theme cards, buyer home/cat/pdp/checkout/404 × 3 viewports, theme attrs, WhatsApp intercept).
