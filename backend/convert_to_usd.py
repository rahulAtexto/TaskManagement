"""
One-time: turns old rates (rupees, yuan, euro ...) into US dollars.

Give how much ONE US dollar is worth in each old currency. Run from the backend
folder, first without --apply: it only shows what would change.

    python convert_to_usd.py INR=90 CNY=7.1
    python convert_to_usd.py INR=90 CNY=7.1 --apply

It converts country pricing, engineers' daily rates and the rate of every task,
so old reports are in dollars too. Make a database backup first: the old
amounts are replaced. Running it again changes nothing that is already in USD.
"""
import sys

import migrations
import models
import task_logic as tl
from database import SessionLocal, engine


def convert(db, per_usd):
    """Changes the rows (not saved yet). Returns (lines to show, currencies without an exchange rate)."""
    lines, missing = [], set()

    def rate(code):
        if code not in per_usd:
            missing.add(code)
        return per_usd.get(code)

    def usd(amount, one_usd):
        return round((amount or 0) / one_usd, 2)

    # tasks first: a task without a saved currency uses its engineer's
    for t in db.query(models.TaskAssignment).order_by(models.TaskAssignment.id):
        code = tl.currency_of(t)[0]
        if code != tl.USD[0] and rate(code):
            new = usd(t.test_rate, rate(code))
            lines.append(f"task {t.id} ({t.project_id}): {t.test_rate or 0} {code} -> {new} USD")
            t.test_rate = new
            t.rate_currency, t.rate_currency_symbol = tl.USD
    for u in db.query(models.User).filter(models.User.user_type == "engineer").order_by(models.User.id):
        code = (tl.engineer_currency(db, u) or tl.LEGACY_CURRENCY)[0]
        if code != tl.USD[0] and (u.ft_test_rate_per_day or u.retest_rate_per_day) and rate(code):
            ft, re = usd(u.ft_test_rate_per_day, rate(code)), usd(u.retest_rate_per_day, rate(code))
            lines.append(f"engineer {u.user_id}: {u.ft_test_rate_per_day or 0} / {u.retest_rate_per_day or 0} "
                         f"{code} -> {ft} / {re} USD")
            u.ft_test_rate_per_day, u.retest_rate_per_day = ft, re
            u.rate_currency, u.rate_currency_symbol = tl.USD
    db.flush()
    for p in db.query(models.CountryPricing).order_by(models.CountryPricing.country):
        if p.currency != tl.USD[0] and rate(p.currency):
            ft, re = usd(p.ft_test_rate, rate(p.currency)), usd(p.retest_rate, rate(p.currency))
            lines.append(f"pricing {p.country}: {p.ft_test_rate} / {p.retest_rate} {p.currency} -> {ft} / {re} USD")
            p.ft_test_rate, p.retest_rate = ft, re
            p.currency, p.currency_symbol = tl.USD
    return lines, missing


def main(args):
    apply = "--apply" in args
    per_usd = {}
    try:
        for arg in args:
            if arg != "--apply":
                code, value = arg.split("=")
                per_usd[code.strip().upper()] = float(value)
        if not all(0 < v < float("inf") for v in per_usd.values()):
            raise ValueError
    except ValueError:
        sys.exit(__doc__)

    migrations.run(engine)      # saves the old currency on older rows
    db = SessionLocal()
    try:
        lines, missing = convert(db, per_usd)
        print("\n".join(lines) or "Nothing to convert.")
        if missing:
            print("\nNot converted, give their rate too:", ", ".join(f"{c}=..." for c in sorted(missing)))
        if apply:
            db.commit()
            print(f"\nSaved: {len(lines)} change(s).")
        else:
            db.rollback()
            print("\nNothing was saved. Add --apply to save these changes.")
    finally:
        db.close()


if __name__ == "__main__":
    main(sys.argv[1:])
