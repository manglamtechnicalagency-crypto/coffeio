export const cafe = {
  phone: '+91 97845 60707', tel: 'tel:+919784560707',
  directions: 'https://maps.app.goo.gl/74DKu1WL9os9HvUL7',
  order: 'https://onelink.to/coffeioapp',
  menu: 'https://www.swiggy.com/city/bikaner/coffeio-chanakya-nagar-jnv-colony-rest956347',
  address: '4D, 21, Sector 4, JNV Colony, Bikaner, Rajasthan 334003',
}

export const drinks = [
  {id: 'latte', title: 'Iced Latte', lines: ['Iced', 'Latte'], notes: ['Espresso', 'Cold milk'], color: '#b6e3f3', alt: 'Espresso swirling into milk over ice in a tall glass'},
  {id: 'flat', title: 'Flat White', lines: ['Flat', 'White'], notes: ['Espresso', 'Microfoam'], color: '#ffb797', alt: 'A flat white with leaf-shaped latte art in a ceramic cup'},
  {id: 'matcha', title: 'Mango Matcha Latte', lines: ['Mango', 'Matcha'], notes: ['Matcha', 'Mango'], color: '#e0edaa', alt: 'A layered mango matcha latte with green tea and golden mango'},
]

export const stops = [
  {title:'Brew', at:0, hold:[0,.06]},
  {title:drinks[0].title, at:.30, hold:[.30,.38]},
  {title:drinks[1].title, at:.60, hold:[.60,.68]},
  {title:drinks[2].title, at:.96, hold:[.92,1]},
] as const

export const pair = [
  {id:'burger',name:'Spicy Paneer Burger', category:'Food', alt:'A paneer burger in a sesame bun'},
  {id:'cake', name:'Biscoff Cheesecake', category:'Desserts', alt:'A slice of cheesecake with a caramelised biscuit'},
]

export const categories = [
  {name: 'Hot coffee', items: ['Flat White', 'Americano', 'Pistachio Latte', 'Coffeio Longar Classic', 'Chocolate Affogato']},
  {name: 'Cold drinks', items: ['Iced Latte', 'Iced Mocha', 'Iced Americano', 'Deconstructed Iced Coffee', 'Mango Matcha Latte']},
  {name: 'Food', items: ['Spicy Paneer Burger', 'Peri Peri Paneer Popcorns', 'Nachos Chips & Dips']},
  {name: 'Desserts', items: ['Biscoff Cheesecake', 'Mango Cheese Cake', 'New York Baked Cheesecake', 'Fudge Brownie with Ice Cream']},
]
