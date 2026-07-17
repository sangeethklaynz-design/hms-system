# UI Ship Checklist

Copy and tick before finishing UI work:

```
- [ ] Matched existing spacing, radii, typography (text-[10px] labels, rounded-xl inputs)
- [ ] Purple for primary CTA / active tab; amber for filter focus; red for delete
- [ ] No decorative modal bottom accent bars
- [ ] No centered purple modal header icon tiles (`w-14 h-14 ... bg-purple-50`)
- [ ] No native dark date pickers (use DateFilter; `variant="field"` in booking forms)
- [ ] Table actions use ActionMenu with correct labels/colors
- [ ] Hotel + restaurant twins updated when UX is shared
- [ ] Modals: healthy outer padding; nested dialogs z-[60]
- [ ] Empty states / colspan still correct after column changes
- [ ] patterns.md updated if a new convention or bug fix was learned
- [ ] New hotel bookings use status Pending + BookingSuccessModal (Print/Email); Reservations statuses via RESERVATION_STATUS_OPTIONS
- [ ] Toasts use navy shell (white + `#01052a` border/dot); status pills use PMS colors (amber/emerald/blue/slate/red/orange)
```

## Quick greps for regressions

```bash
# Forbidden modal accent bars
rg "rounded-b-\[28px\]" src/app/components

# Hand-rolled action menus (prefer ActionMenu)
rg "MoreVertical" src/app/components --glob "*.jsx"
```
