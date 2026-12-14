"""Generate FAKE sample workbooks for testing (no real figures)."""
from openpyxl import Workbook
import os
out = os.path.join(os.path.dirname(__file__), '..', 'samples')
os.makedirs(out, exist_ok=True)

def wb(path, budget, actual, names=('budget', 'actual')):
    w = Workbook(); a = w.active; a.title = names[0]
    for r in budget: a.append(r)
    if names[1]:
        b = w.create_sheet(names[1])
        for r in actual: b.append(r)
    w.save(os.path.join(out, path))

H = ['branch_code', 'branch_name', 'งานก่อสร้าง', 'ระบบไฟฟ้า', 'อุปกรณ์']
bud = [H, ['T-001', 'สาขาตัวอย่าง A', 1000000, 200000, 500000], ['T-002', 'สาขาตัวอย่าง B', 800000, 150000, 400000], ['T-003', 'สาขาตัวอย่าง C', 900000, 0, 300000]]
act = [H, ['T-001', 'สาขาตัวอย่าง A', 850000, 190000, 520000], ['T-002', 'สาขาตัวอย่าง B', 900000, 120000, 100000], ['T-003', 'สาขาตัวอย่าง C', 600000, 5000, 300000]]
wb('template_capex_WAG.xlsx', bud, act)

# partial update: only branch T-001 (BR-04) with changed numbers
wb('update_only_T001.xlsx', [H, ['T-001', 'สาขาตัวอย่าง A', 1000000, 200000, 500000]], [H, ['T-001', 'สาขาตัวอย่าง A', 1100000, 210000, 520000]])

# row errors: negative, text, duplicate branch, empty cell
bad_act = [H, ['T-001', 'สาขาตัวอย่าง A', -5, 190000, 'abc'], ['T-002', 'สาขาตัวอย่าง B', 900000, None, 100000], ['T-002', 'สาขาตัวอย่าง B', 1, 1, 1]]
wb('error_rows.xlsx', bud, bad_act)

# structural: missing actual sheet
wb('error_missing_sheet.xlsx', bud, None, names=('budget', None))
# structural: no branch column
nb = [['x', 'งานก่อสร้าง'], [1, 2]]
wb('error_no_branch_column.xlsx', nb, nb)
print('ok')
