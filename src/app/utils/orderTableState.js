export const activeDineInStatuses = new Set(["pending", "preparing", "ready"]);

export function reconcileTablesWithOrders(tables, orders) {
  const activeTableOrders = new Map(
    orders
      .filter((order) => order.type === "dine-in" && order.tableId && activeDineInStatuses.has(order.status))
      .map((order) => [order.tableId, order.id])
  );

  return tables.map((table) => {
    if (table.status === "reserved") return table;

    const activeOrderId = activeTableOrders.get(table.id);
    if (activeOrderId) {
      return { ...table, status: "occupied", currentOrderId: activeOrderId };
    }

    if (table.status === "occupied") {
      const { currentOrderId, ...availableTable } = table;
      return { ...availableTable, status: "available" };
    }

    return table;
  });
}

export function createInvoiceFromOrder(order) {
  const subtotal = order.total ?? order.items.reduce((sum, item) => sum + item.qty * item.price, 0);
  const tax = Math.round(subtotal * 0.15);

  return {
    id: `rec-${order.id}`,
    orderId: order.id,
    tableNumber: order.tableNumber,
    items: order.items,
    subtotal,
    tax,
    discount: 0,
    total: subtotal + tax,
    paymentStatus: "unpaid",
    createdAt: order.createdAt,
    customerName: order.customerName ?? (order.tableNumber ? `Table ${order.tableNumber}` : "Walk-in"),
    type: order.type,
  };
}
