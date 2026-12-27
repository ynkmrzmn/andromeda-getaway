// Starting content. The first admin sign-in copies it into Firestore; from then on it is
// edited in the admin dashboard, not here. Nothing here is a real property, price or date.
export const SITE = {
  heading: 'THE BATCH GETAWAY 2027',
  tagline: 'One Batch. One Getaway. A Lot of Memories.',
  intro: 'A proposed anniversary staycation for our batch, sometime after Raya 2027. Look through the places we have shortlisted, see what it would cost, then tell us which weekends you can make.',
  when: 'After Raya 2027',
  expected: 30,
  target: 200,
  accomLow: 80,
  accomHigh: 120,
  items: [
    { id: 'food', label: 'Food and meals', low: 40, high: 50 },
    { id: 'drinks', label: 'Drinks and snacks', low: 10, high: 15 },
    { id: 'misc', label: 'Activities and miscellaneous', low: 10, high: 15 }
  ],
  itinerary: [
    { when: 'Day 1, afternoon', title: 'Check-in and room allocation', note: 'Drop the bags, claim a bed, find the good pillow.' },
    { when: 'Day 1, afternoon', title: 'Swimming and leisure time', note: 'Pool, naps and catching up at our own pace.' },
    { when: 'Day 1, evening', title: 'BBQ and dinner', note: 'Grill duty is shared. So is the washing up.' },
    { when: 'Day 1, night', title: 'Group games', note: 'Teams, small prizes, old rivalries.' },
    { when: 'Day 1, late', title: 'Karaoke and movie night', note: 'Sing first, then settle in for a film.' },
    { when: 'Day 2, morning', title: 'Breakfast together', note: 'Something simple, everyone at one table.' },
    { when: 'Day 2, morning', title: 'Group photography', note: 'The full batch photo, before anyone leaves.' },
    { when: 'Day 2, noon', title: 'Check-out', note: 'Tidy up, say goodbye, drive home safely.' }
  ],
  showBudget: false,
  votingOpen: true,
  rsvpOpen: true
};

const stay = (n, art) => ({
  id: 'placeholder-' + n, order: n, placeholder: true, art, name: 'Stay option ' + n,
  location: '', price: null, capacity: null, bedrooms: null, facilities: [],
  description: '', tiktok: '', maps: '', photos: []
});
export const VILLAS = [stay(1, 0), stay(2, 1), stay(3, 2)];

const weekend = n => ({ id: 'placeholder-' + n, order: n, label: 'Weekend option ' + n, start: '', end: '', note: '' });
export const WEEKENDS = [weekend(1), weekend(2), weekend(3), weekend(4)];

export const FACILITIES = ['Private pool', 'BBQ area', 'Karaoke', 'Kitchen', 'Air conditioning', 'Wi-Fi', 'Parking', 'Projector or TV', 'Surau space', 'Near the beach'];
