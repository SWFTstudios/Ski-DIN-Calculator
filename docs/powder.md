# Powder from the rider’s view

Try Cloudbreak → First Light for rolling snow, Featherbed for pillows and trees, and Cathedral for the steepest spines. Follow a friend through a turn to see the plume across your path. Switch between skis and a snowboard to compare the snow near the tips and the track left behind.

## Visual references

The references informed the effects. No frames, audio, photographs or video files are bundled with the game.

* [Abe Kislevitz, Mammoth group POV](https://www.youtube.com/watch?v=vR1pk415Xio) and [Alta, High Rustler](https://www.burkealder.com/adventure/high-rustler-best-ski-powder-runs-in-utah-alta-ski-resort) informed the resort view. Keep a clear sightline through the first few metres of mist, then let it hang behind a turn.
* [Travis Rice, Japan and Jackson Hole](https://www.youtube.com/watch?v=M2jTDRMovvg) and [Alaska and the Alps](https://www.youtube.com/watch?v=EzGPmg4fFL8) provided backcountry snowboard references. The board sheds snow across its nose. Each ski sheds a separate curl.
* [Épéna north face](https://www.youtube.com/watch?v=MT8pVbtk6-U) and [Aiguille du Midi, Mallory](https://www.youtube.com/watch?v=3i7IXrS35AY) provided steep-face references. The wind texture runs across the fall line. Cool shading in depressions keeps the relief visible in diffuse light.

## Browser implementation

The surface uses the same snow map at two scales. The extra close-range sample fades with distance. Surface height stays within the previous five-centimetre variation around the nominal depth. The underlying riding physics are unchanged.

The spray shares a 640-point pool and a single generated texture. Three tiles hold mist and one holds denser clumps. Clumps fall faster. Nearby riders draw on a shared allowance that refills at 150 points per second, fading between 18 and 32 metres. They share the existing renderer. Split-screen players keep their individual trench geometry.
