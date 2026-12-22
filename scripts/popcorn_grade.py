"""Grade the picture before drawing bright captions or thumbnail type."""
# Lift the darker cinema reds without changing the highlights or darkest outlines.
GRADE="lutyuv=y='val+26*exp(-pow((val-89)/75,2))*clip((val-28)/26,0,1)':u='128+(val-128)*0.96+2.7':v='128+(val-128)*0.93'"
