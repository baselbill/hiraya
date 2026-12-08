// One place for the till total. Discounts only reduce the price.
// A line percent comes off that line. An order percent and a fixed CHF
// amount come off the order once, then are shared across the lines.

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

export function priceLines(lines, { orderPercent = 0, orderAmount = 0, rate = 0 } = {}) {
  const prepared = (lines || []).map(line => {
    const menu = round2((Number(line.unit) || 0) * (Number(line.qty) || 0))
    const linePct = Math.max(0, Number(line.percent ?? line.discount?.percent) || 0)
    const after = round2(menu * (1 - linePct / 100))
    return { line, menu, after, lineDiscount: round2(menu - after) }
  })
  const base = round2(prepared.reduce((sum, row) => sum + row.after, 0))
  const percentOff = round2(base * Math.max(0, Number(orderPercent) || 0) / 100)
  const fixed = Math.max(0, Number(orderAmount) || 0)
  const orderOff = Math.min(base, round2(percentOff + fixed))
  let allocated = 0
  return prepared.map((row, index) => {
    const last = index === prepared.length - 1
    const share = last ? round2(orderOff - allocated) : (base > 0 ? round2(orderOff * row.after / base) : 0)
    if (!last) allocated = round2(allocated + share)
    const charged = round2(Math.max(0, row.after - share))
    const net = rate ? round2(charged / (1 + rate)) : charged
    return {
      line: row.line,
      menu: row.menu,
      charged,
      discount: round2(row.menu - charged),
      lineDiscount: row.lineDiscount,
      orderShare: share,
      net,
      vat: round2(charged - net),
      rate,
    }
  })
}

export function sumPriced(rows) {
  return (rows || []).reduce((sum, row) => ({
    charged: round2(sum.charged + row.charged),
    discount: round2(sum.discount + row.discount),
    vat: round2(sum.vat + row.vat),
    net: round2(sum.net + row.net),
    menu: round2(sum.menu + row.menu),
    orderShare: round2(sum.orderShare + row.orderShare),
  }), { charged: 0, discount: 0, vat: 0, net: 0, menu: 0, orderShare: 0 })
}
