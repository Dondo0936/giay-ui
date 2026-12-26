const dishes = [
  { name: 'Phở tái', price: 65000, count: 3 },
  { name: 'Phở gà', price: 60000, count: 2 },
  { name: 'Quẩy', price: 5000, count: 4 },
  { name: 'Cà phê sữa đá', price: 30000, count: 5 },
];

const list = document.querySelector('#dishes');

list.innerHTML = dishes
  .map((dish) => `<li>${dish.count} ${dish.name} <b>${money(dish.price * dish.count)}</b></li>`)
  .join('');

document.querySelector('#total').textContent = money(total(dishes));
