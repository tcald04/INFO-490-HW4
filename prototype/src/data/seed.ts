// Sample data: a Paris trip combining Model A's and Model B's content,
// and a downtown Chicago weekend for usability testing.

import { type AppData, type Reference, type Trip, UNSORTED_ID } from "./types";

const refs: Reference[] = [
  { id: "r-flore", title: "Café de Flore", kind: "restaurant", groupId: "food", url: "https://cafedeflore.fr", description: "Classic café terrace for a long, unhurried lunch." },
  { id: "r-comptoir", title: "Le Comptoir du Relais", kind: "restaurant", groupId: "food", description: "Bistro · Saint-Germain · no reservations at lunch" },
  { id: "r-breizh", title: "Breizh Café", kind: "restaurant", groupId: "food", url: "https://breizhcafe.com", description: "Buckwheat crêpes · Le Marais" },
  { id: "r-cler", title: "Rue Cler market street", kind: "place", groupId: "food", description: "7th arr. — cheese, fruit, picnic stuff" },
  { id: "r-louvre", title: "Louvre — timed entry", kind: "place", groupId: "sights", url: "https://louvre.fr", description: "Pyramid entrance, tickets in email" },
  { id: "r-orsay", title: "Musée d'Orsay", kind: "place", groupId: "sights", url: "https://musee-orsay.fr", description: "Reserved slot, Entrance C" },
  { id: "r-orangerie", title: "Musée de l'Orangerie", kind: "place", groupId: "sights", url: "https://musee-orangerie.fr", description: "Monet's Water Lilies — small, good for a short visit" },
  { id: "r-eiffel", title: "Eiffel Tower summit", kind: "place", groupId: "sights", description: "Booked, arrive 15 min early" },
  { id: "r-tuileries", title: "Walk the Tuileries", kind: "place", groupId: "walks", description: "Between Louvre and Concorde" },
  { id: "r-montmartre", title: "Montmartre wander", kind: "place", groupId: "walks", description: "Sacré-Cœur, Place du Tertre" },
  { id: "r-marais", title: "Le Marais self-guided walk", kind: "link", groupId: "walks", url: "https://parisbywalk.com/marais", description: "Route with 12 stops, about 2 hours" },
  { id: "r-shakespeare", title: "Shakespeare and Company", kind: "place", groupId: "walks", description: "Bookshop · Left Bank, near Notre-Dame" },
  { id: "r-passages", title: "\"Hidden passages of Paris\"", kind: "video", groupId: "walks", url: "https://youtube.com/watch?v=passages", description: "YouTube · 12 min walking tour of covered arcades" },
  { id: "r-trocadero", title: "Sunset at Trocadéro (reel)", kind: "video", groupId: UNSORTED_ID, url: "https://instagram.com/reel/trocadero-sunset", description: "Best view of the tower at golden hour" },
  { id: "r-arrive", title: "Arrive CDG, RER B to hotel", kind: "note", groupId: "transport", description: "Flight AF 007 lands T2E" },
  { id: "r-depart", title: "RER B to CDG", kind: "note", groupId: "transport", description: "Flight AF 008 departs 15:40" },
  { id: "r-navigo", title: "Buy Navigo Easy card", kind: "note", groupId: "transport", description: "Any metro station — load a carnet" },
  { id: "r-luggage", title: "Ask hotel about luggage storage", kind: "note", groupId: UNSORTED_ID, description: "For the last day, before the flight" },
];

const paris: Trip = {
  id: "t-paris",
  name: "Paris",
  destination: "Paris, France",
  startDate: "2027-06-10",
  endDate: "2027-06-13",
  groups: [
    { id: UNSORTED_ID, name: "Unsorted" },
    { id: "food", name: "Food & Drink" },
    { id: "sights", name: "Museums & Sights" },
    { id: "walks", name: "Neighborhoods & Walks" },
    { id: "transport", name: "Getting around" },
  ],
  references: Object.fromEntries(refs.map((r) => [r.id, r])),
  referenceOrder: refs.map((r) => r.id),
  // Includes overlaps to demonstrate the calendar layout: Day 1 has a two-way clash
  // (Louvre runs into Café de Flore), Day 3 a three-activity cluster around Orsay.
  activities: [
    { id: "a-arrive", date: "2027-06-10", time: "10:30", endTime: "12:00", referenceId: "r-arrive" },
    { id: "a-louvre", date: "2027-06-10", time: "15:00", endTime: "17:30", referenceId: "r-louvre" },
    { id: "a-flore", date: "2027-06-10", time: "17:00", endTime: "18:00", referenceId: "r-flore" },
    { id: "a-tuileries", date: "2027-06-10", time: null, endTime: null, referenceId: "r-tuileries" },
    { id: "a-breizh", date: "2027-06-11", time: "12:30", endTime: "13:30", referenceId: "r-breizh" },
    { id: "a-cler", date: "2027-06-11", time: null, endTime: null, referenceId: "r-cler" },
    { id: "a-eiffel", date: "2027-06-11", time: "18:30", endTime: "20:00", referenceId: "r-eiffel" },
    { id: "a-orsay", date: "2027-06-12", time: "10:00", endTime: "12:30", referenceId: "r-orsay" },
    { id: "a-orangerie", date: "2027-06-12", time: "11:00", endTime: "12:00", referenceId: "r-orangerie" },
    { id: "a-marais", date: "2027-06-12", time: "12:00", endTime: "14:00", referenceId: "r-marais" },
    { id: "a-montmartre", date: "2027-06-12", time: null, endTime: null, referenceId: "r-montmartre" },
    { id: "a-depart", date: "2027-06-13", time: "13:00", endTime: "14:00", referenceId: "r-depart" },
  ],
  updatedAt: Date.now(),
};

// Familiar-destination trip for usability testing (the app has no map integration).
// Lou Malnati's is deliberately left out: participants add it themselves in the first task,
// so Friday and Saturday evenings are kept open for dinner.
const chicagoRefs: Reference[] = [
  { id: "c-portillos", title: "Portillo's", kind: "restaurant", groupId: "food", url: "https://www.portillos.com", description: "River North · Chicago-style hot dogs and Italian beef" },
  { id: "c-billygoat", title: "Billy Goat Tavern", kind: "restaurant", groupId: "food", description: "Lower Michigan Ave · classic cheeseburger counter" },
  { id: "c-purplepig", title: "The Purple Pig", kind: "restaurant", groupId: "food", description: "Magnificent Mile · small plates, can have a wait" },
  { id: "c-garrett", title: "Garrett Popcorn", kind: "restaurant", groupId: "food", description: "Try the Chicago Mix (caramel + cheese)" },
  { id: "c-artinstitute", title: "Art Institute of Chicago", kind: "place", groupId: "sights", url: "https://www.artic.edu", description: "Michigan Ave · timed-entry tickets in email" },
  { id: "c-bean", title: "Millennium Park & Cloud Gate", kind: "place", groupId: "sights", description: "\"The Bean\" — free, best early or in the evening" },
  { id: "c-skydeck", title: "Skydeck at Willis Tower", kind: "place", groupId: "sights", url: "https://theskydeck.com", description: "Glass ledge on the 103rd floor · booked" },
  { id: "c-360", title: "360 CHICAGO observation deck", kind: "place", groupId: "sights", description: "Michigan Ave · alternative view if Skydeck is busy" },
  { id: "c-field", title: "Field Museum", kind: "place", groupId: "sights", url: "https://www.fieldmuseum.org", description: "Museum Campus · plan at least 3 hours" },
  { id: "c-cruise", title: "Architecture river cruise", kind: "place", groupId: "walks", url: "https://www.architecture.org", description: "Departs from the Riverwalk at Michigan Ave · about 90 min" },
  { id: "c-riverwalk", title: "Chicago Riverwalk", kind: "place", groupId: "walks", description: "Walk along the river between Lake Shore Dr and Franklin St" },
  { id: "c-navypier", title: "Navy Pier", kind: "place", groupId: "walks", url: "https://navypier.org", description: "Lakefront views · Ferris wheel" },
  { id: "c-magmile", title: "Magnificent Mile", kind: "place", groupId: "walks", description: "Shopping along N Michigan Ave" },
  { id: "c-arrive", title: "Arrive ORD, Blue Line downtown", kind: "note", groupId: "transport", description: "Flight lands around 1:30 pm · about 45 min by train" },
  { id: "c-depart", title: "Blue Line to O'Hare", kind: "note", groupId: "transport", description: "Leave by 2:00 pm for a 4:30 pm flight" },
  { id: "c-ventra", title: "Get a Ventra pass", kind: "note", groupId: "transport", url: "https://www.transitchicago.com", description: "Use the Ventra app or a station machine for CTA trains and buses" },
  { id: "c-checkout", title: "Ask hotel about late checkout", kind: "note", groupId: UNSORTED_ID, description: "Sunday, before heading to the airport" },
  { id: "c-cubs", title: "Cubs game at Wrigley Field?", kind: "note", groupId: UNSORTED_ID, description: "Check the schedule — Red Line to Addison" },
];

const chicago: Trip = {
  id: "t-chicago",
  name: "Chicago weekend",
  destination: "Downtown Chicago, Illinois",
  startDate: "2027-09-17",
  endDate: "2027-09-19",
  groups: [
    { id: UNSORTED_ID, name: "Unsorted" },
    { id: "food", name: "Food & Drink" },
    { id: "sights", name: "Sights & Museums" },
    { id: "walks", name: "River & Lakefront" },
    { id: "transport", name: "Getting around" },
  ],
  references: Object.fromEntries(chicagoRefs.map((r) => [r.id, r])),
  referenceOrder: chicagoRefs.map((r) => r.id),
  activities: [
    { id: "ca-arrive", date: "2027-09-17", time: "13:30", endTime: "14:30", referenceId: "c-arrive" },
    { id: "ca-bean", date: "2027-09-17", time: null, endTime: null, referenceId: "c-bean" },
    { id: "ca-riverwalk", date: "2027-09-17", time: null, endTime: null, referenceId: "c-riverwalk" },
    { id: "ca-artinstitute", date: "2027-09-18", time: "10:00", endTime: "13:00", referenceId: "c-artinstitute" },
    { id: "ca-portillos", date: "2027-09-18", time: "13:30", endTime: "14:30", referenceId: "c-portillos" },
    { id: "ca-cruise", date: "2027-09-18", time: "15:30", endTime: "17:00", referenceId: "c-cruise" },
    { id: "ca-skydeck", date: "2027-09-19", time: "10:00", endTime: "11:00", referenceId: "c-skydeck" },
    { id: "ca-depart", date: "2027-09-19", time: "14:00", endTime: "15:00", referenceId: "c-depart" },
  ],
  updatedAt: Date.now() - 86_400_000,
};

export const seedData = (): AppData => ({ version: 1, trips: [paris, chicago] });
