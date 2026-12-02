# Frame-synced SFX cue timings for "The Barren Field & The Roadside Inn" (`clever`).
# 1428 frames @ 30 fps = 47.6000 s (audio matches 47.569 s voice -> 1428 frames padded/aligned cleanly).
import json

FPS = 30
TOTAL = 1428
DUR = TOTAL / FPS  # 47.600000 s
fr = lambda f: f / FPS

COIN_PURSE = fr(28)       # 0.93s: "entire fortune" heavy gold pouch clink
BROTHER_LAUGH = fr(135)   # 4.50s: "brother called him an idiot" smug chuckle
WHIP_1 = fr(175)          # 5.83s: Beat 1 -> Beat 2 whip
DRY_WIND_STEP = fr(220)   # 7.33s: barren field soil/rocks & neighbors refusing
COUNT_CART = fr(390)      # 13.00s: counting passing wooden carts along road
WHIP_2 = fr(495)          # 16.50s: Beat 2 -> Beat 3 whip
MERCHANT_OFFER = fr(522)  # 17.40s: merchant offering twin gold coin bags
REFUSE_THUD = fr(585)     # 19.50s: firm refusal
WHIP_3 = fr(611)          # 20.37s: Whip 3 glide straight through Zone B Cottage Archway
EMPTY_POCKET = fr(670)    # 22.33s: savings ran out -> empty pocket sigh
SELL_FURNITURE = fr(715)  # 23.83s: wooden furniture sold & carried out
BROTHER_BEG = fr(795)     # 26.50s: brother begging to sell
WHIP_4 = fr(885)          # 29.50s: Whip 4 out Cottage Archway onto highway site
HIGHWAY_BUILD = fr(900)   # 30.00s: King's Highway stone picks, mallets & flagstone slab
REVEAL_CHIME = fr(1025)   # 34.17s: "suddenly everything made sense" lightbulb chime
CARTS_TRAFFIC = fr(1150)  # 38.33s: busy cart wheels rolling past two markets
WHIP_5 = fr(1237)         # 41.23s: Whip 5 into Golden Wayfarer's Inn reveal
INN_FLOURISH = fr(1245)   # 41.50s: Wayfarer's Inn construction flourish & warm chimes
INN_CHEERS = fr(1335)     # 44.50s: travellers clinking tankard mugs & coin tips


def words(path="voice/clever/words_clean.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)
