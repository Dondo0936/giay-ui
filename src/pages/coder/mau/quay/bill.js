/** Cộng tiền các món trong một bàn. */
function total(dishes) {
  return dishes.reduce((sum, dish) => sum + dish.price * dish.count, 0);
}

/** 485000 thành 485.000 ₫ */
function money(amount) {
  return `${amount.toLocaleString('vi-VN')} ₫`;
}
