test('Cộng đúng tiền các món', () => {
  const dishes = [
    { price: 65000, count: 3 },
    { price: 5000, count: 4 },
  ];
  equal(total(dishes), 215000);
});

test('Viết tiền kiểu Việt Nam', () => {
  equal(money(485000), '485.000 ₫');
});
