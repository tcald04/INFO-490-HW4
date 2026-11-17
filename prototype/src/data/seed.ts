// Sample data combining Model A's and Model B's Paris content.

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

const lisbon: Trip = {
  id: "t-lisbon",
  name: "Lisbon long weekend",
  destination: "Lisbon, Portugal",
  startDate: "2027-09-17",
  endDate: "2027-09-19",
  groups: [{ id: UNSORTED_ID, name: "Unsorted" }],
  references: {},
  referenceOrder: [],
  activities: [],
  updatedAt: Date.now() - 86_400_000,
};

export const seedData = (): AppData => ({ version: 1, trips: [paris, lisbon] });
