const samples = [
  ["AirPods case","Gate 12","White charging case with a flower sticker."],
  ["AirPods case","Gate 4","Blue silicone case with a metal clip."],
  ["Backpack","Baggage claim","Black canvas bag with a red zipper."],
  ["Backpack","Security","Green hiking bag with a mountain patch."],
  ["Wallet","Food court","Brown leather folding wallet."],
  ["Wallet","Gate 8","Small blue wallet with a star pin."],
  ["Phone","Gate 2","Black smartphone in a transparent cover."],
  ["Phone","Security","Pink phone with a heart sticker."],
  ["Laptop","Gate 7","Silver laptop with a moon sticker."],
  ["Tablet","Food court","Gray tablet in a purple folding cover."],
  ["Bottle","Gate 12","Green metal water bottle with a bamboo lid."],
  ["Bottle","Security","Blue insulated flask with a handle."],
  ["Jacket","Gate 9","Navy jacket with a striped lining."],
  ["Scarf","Gate 5","Red wool scarf with fringes."],
  ["Glasses","Baggage claim","Round glasses with gold frames."],
  ["Umbrella","Arrivals","Yellow umbrella with a wooden handle."],
  ["Keys","Security","Three keys on a dolphin keyring."],
  ["Suitcase","Baggage claim","Silver hard-shell suitcase with an orange strap."],
  ["Watch","Gate 3","Black digital watch with a rubber strap."],
  ["Toy","Gate 6","Brown teddy bear wearing a green bow."],
  ["AirPods case","Gate 12","Lavender charging case with a silver butterfly clip."],
  ["AirPods case","Security","White case in a red cover with a cherry charm."],
  ["AirPods case","Food court","Black charging case with a striped wrist loop."],
  ["Backpack","Gate 10","Navy canvas backpack with a space patch."],
  ["Backpack","Gate 4","Black backpack with a sunflower pin."],
  ["Backpack","Arrivals","Orange hiking backpack with a torn side pocket."],
  ["Wallet","Gate 3","Green fabric wallet with a brass snap."],
  ["Wallet","Security","Red leather wallet with a bicycle stamp."],
  ["Wallet","Arrivals","Black zippered wallet with a checkerboard pattern."],
  ["Phone","Food court","Silver phone with a lemon print cover."],
  ["Phone","Gate 11","Black phone in a blue glitter cover."],
  ["Phone","Gate 2","White phone with a rainbow wrist strap."],
  ["Laptop","Security","Black laptop with a rocket decal."],
  ["Laptop","Gate 5","Silver laptop in a cork sleeve."],
  ["Tablet","Gate 9","Tablet with a yellow dinosaur cover."],
  ["Tablet","Security","Tablet in a navy keyboard cover."],
  ["Bottle","Gate 1","Orange sports bottle with a flip lid."],
  ["Bottle","Food court","Steel flask with a penguin engraving."],
  ["Bottle","Gate 12","Purple bottle with a clear straw."],
  ["Jacket","Gate 3","Black rain jacket with a reflective stripe."],
  ["Jacket","Food court","Denim jacket with a cactus patch."],
  ["Scarf","Security","Green plaid scarf with a cream fringe."],
  ["Scarf","Gate 6","Purple silk scarf with a crane print."],
  ["Glasses","Gate 7","Rectangular glasses with red frames."],
  ["Glasses","Food court","Black folding glasses in a spotted pouch."],
  ["Umbrella","Gate 10","Clear umbrella with a pink curved handle."],
  ["Umbrella","Arrivals","Navy umbrella with white clouds."],
  ["Keys","Gate 4","Two keys attached to a guitar charm."],
  ["Keys","Baggage claim","Brass keys on a braided orange cord."],
  ["Suitcase","Gate 8","Blue rolling suitcase with a panda tag."],
  ["Suitcase","Baggage claim","Red suitcase with a lime strap."],
  ["Suitcase","Arrivals","Black suitcase with a violet ribbon."],
  ["Watch","Security","Silver watch with a brown leather band."],
  ["Watch","Gate 1","Pink digital watch with a star pattern."],
  ["Toy","Gate 6","White plush rabbit with a yellow bow."],
  ["Toy","Arrivals","Orange plush fox with a green scarf."],
  ["Backpack","Gate 11","Gray backpack with a piano patch."],
  ["Wallet","Gate 12","Tan wallet with a sailboat emblem."],
  ["Umbrella","Security","Compact teal umbrella with a cork handle."],
  ["AirPods case","Gate 7","Mint earbud case with a strawberry charm."]
].map(([item,place,note],index)=>({id:"LF-"+(101+index),item,place,note}));

const aliases = {
  "AirPods case": /\b(?:air\s?pods?|ear\s?buds?|earphones?|wireless headphones?)\b.*?\b(?:cases?|holders?|boxes?)\b|\bcharging case\b/i,
  Backpack:/\b(backpacks?|rucksacks?|schoolbags?|hiking bags?|canvas bags?)\b/i, Wallet:/\b(wallets?|billfolds?)\b/i,
  Phone:/\b(phones?|smartphones?|iphones?|cellphones?)\b/i, Laptop:/\b(laptops?|notebooks?|macbooks?)\b/i,
  Tablet:/\b(tablets?|ipads?)\b/i, Bottle:/\b(bottles?|flasks?|thermos)\b/i,
  Jacket:/\b(jackets?|coats?)\b/i, Scarf:/\b(scarf|scarves)\b/i, Glasses:/\b(glasses|spectacles)\b/i,
  Umbrella:/\b(umbrellas?|parasol)\b/i, Keys:/\b(keys?|keyring)\b/i, Suitcase:/\b(suitcases?|trolley case)\b/i,
  Watch:/\b(watches|watch|wristwatch)\b/i, Toy:/\b(toys?|teddy|plush|bear|stuffed animal)\b/i
};
const skip=new Set("i a an my your the at it with was is have has near and of on to found lost in from left last please airport yesterday sticker case small".split(" "));
function words(s){
  return new Set((s.toLowerCase().replace(/floral|daisy|blossom/g,"flower").replace(/grey/g,"gray").match(/[a-z]+/g)||[]).filter(w=>!skip.has(w)));
}
function gateNumber(text){
  return text.match(/\bgate\s*(\d+)\b/i)?.[1];
}
function retrieve(query,records){
  const kinds=Object.keys(aliases).filter(k=>aliases[k].test(query));
  const terms=words(query);
  const gate=gateNumber(query);
  return records.flatMap(record=>{
    const type=kinds.includes(record.item);
    if(!type)return [];
    const details=[...words(record.note)].filter(w=>terms.has(w));
    const location=gate ? gateNumber(record.place)===gate : query.toLowerCase().includes(record.place.toLowerCase());
    const score=(type?5:0)+details.length*2+(location?4:0);
    const reasons=[...(type?[record.item]:[]),...(location?[record.place]:[]),...details];
    const caveat=gate && !location ? " The recorded location differs from your gate." : "";
    return [{record,score,summary:"Matching details: "+reasons.join(", ")+"."+caveat}];
  }).sort((a,b)=>b.score-a.score).slice(0,3);
}
if(typeof module!=="undefined")module.exports={samples,retrieve,aliases};
