/* What Second Chair, the gear shop in the lodge, has on its shelves. In-game cash only (wallet.js), never real money, and it never changes how you ride.
   `wear` is what a piece changes on the rider. A piece without a price is not for sale: someone gives it to you. */
const LODGE = {
  name: 'Second Chair', keeper: 'Sal',
  SLOTS: { gtop: 'top', geyes: 'eyes', ghat: 'hat', gdeck: 'deck' }, SECTIONS: { gtop: 'Jackets', geyes: 'Goggles', ghat: 'Hats', gdeck: 'Ski and board graphics' },
  items: {
    glacier: { name: 'Glacier half-zip', slot: 'top', price: 120, wear: { cut: 'anorak', print: 'ice', jacket: '#2f86b8', second: '#dff3f7' } },
    leopard: { name: 'Snow leopard fleece', slot: 'top', price: 160, wear: { cut: 'sherpa', print: 'leopard', jacket: '#ded8ca', second: '#3b3734' } },
    dawn: { name: 'First light shell', slot: 'top', price: 220, wear: { cut: 'shell', print: 'peaks', jacket: '#23345f', second: '#ff8a5c' } },
    aurora: { name: 'Northern lights puffer', slot: 'top', price: 300, wear: { cut: 'puffer', print: 'aurora', jacket: '#141c3a', second: '#141c3a' } },
    gold: { name: 'Gold medal puffer', slot: 'top', price: 450, wear: { cut: 'puffer', print: 'none', jacket: '#d9a62a', second: '#f0c95a' } },
    berry: { name: 'Berry goggles', slot: 'eyes', price: 40, wear: { eyes: 'goggles', lens: '#e0407f', frame: '#f4f1ea', strap: '#7b2450' } },
    deepice: { name: 'Deep ice goggles', slot: 'eyes', price: 60, wear: { eyes: 'goggles', lens: '#2fd0e8', frame: '#10233a', strap: '#2fd0e8' } },
    goldlens: { name: 'Gold lens goggles', slot: 'eyes', price: 110, wear: { eyes: 'goggles', lens: '#f2b93b', frame: '#141517', strap: '#d9a62a' } },
    sunset: { name: 'Sunset pom beanie', slot: 'hat', price: 45, wear: { hat: 'pom', helmet: '#ff6b4a', trim: '#ffd166' } },
    goldlid: { name: 'Gold helmet', slot: 'hat', price: 140, wear: { hat: 'helmet', helmet: '#d9a62a' } },
    crew: { name: 'Crew beanie', slot: 'hat', price: null, how: 'A friend gives you this one', wear: { hat: 'beanie', helmet: '#2f6f5e' } },
    ridge: { name: 'Ridge line', slot: 'deck', price: 90, wear: { art: 'peaks', deck: '#f3a261', ink: '#24416b' } },
    swell: { name: 'Big swell', slot: 'deck', price: 110, wear: { art: 'wave', deck: '#0f4c75', ink: '#e8f3f5' } },
    tiger: { name: 'Tiger', slot: 'deck', price: 130, wear: { art: 'tiger', deck: '#f08a24', ink: '#17120e' } }
  }
};
if (typeof module !== 'undefined') module.exports = LODGE;
