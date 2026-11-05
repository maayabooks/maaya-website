type Review = { quote: string; name: string; rating: 1 | 2 | 3 | 4 | 5; sample?: boolean }

export const shopReviews: Record<'bookshop' | 'stationery', readonly Review[]> = {
  bookshop: [
    { quote: 'I came in for one book and left with a novel I never would have picked up on my own.', name: 'Bookshop visitor', rating: 5, sample: true },
    { quote: 'I sent over my reading list and got help figuring out which editions to look for.', name: 'Book enquiry', rating: 4, sample: true },
  ],
  stationery: [
    { quote: 'I brought in the school list and found the right notebooks, pencils and folders in one visit.', name: 'School supplies shopper', rating: 5, sample: true },
    { quote: 'It was easy to put together a small desk restock without buying full packs of everything.', name: 'Office supplies shopper', rating: 4, sample: true },
  ],
}
