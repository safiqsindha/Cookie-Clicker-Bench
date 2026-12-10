"""GPU Clicker theme: you are an AI lab hoarding compute. All jokes are generic;
no real companies or people."""

CURRENCY = "GPUs"

# Faithful mode: the genre's canonical first eight tiers. Base prices and per-unit
# output follow the real game's published ladder (prices x10 and output x10 so the
# first tier's 0.1/s is an integer; timing and ratios are unchanged).
FAITHFUL_LADDER = [
    # name,                 base_cost, prod
    ("Order Refresher",     150,       1),
    ("Intern",              1_000,     10),
    ("Reseller",            11_000,    80),
    ("Miner Buyout",        120_000,   470),
    ("Colo Cage",           1_300_000, 2_600),
    ("Funding Round",       14_000_000, 14_000),
    ("Hyperscale Campus",   200_000_000, 78_000),
    ("Reactor Deal",        3_300_000_000, 440_000),
]
FAITHFUL_GROWTH = (115, 100)
FAITHFUL_CLICK = 10

RANDOM_NAME_POOL = [
    "Order Refresher", "Intern", "Reseller", "Miner Buyout", "Colo Cage", "Funding Round",
    "Hyperscale Campus", "Reactor Deal", "Sovereign Fund", "Orbital Rack", "Acquihire",
    "GPU Futures", "Cloud Credits", "Gray Market", "Datacenter Lease", "Power Plant",
    "Undersea Cable", "Hype Podcast", "Benchmark Blitz", "Vibes Consultant",
]

UPGRADE_NAMES = ("Better Pitch Deck", "Exclusive Allocation", "Vague AGI Promise")

ICONS = {
    "Order Refresher": "🖱️", "Intern": "🧑‍💻", "Reseller": "📦", "Miner Buyout": "⛏️",
    "Colo Cage": "🗄️", "Funding Round": "💸", "Hyperscale Campus": "🏭", "Reactor Deal": "☢️",
    "Sovereign Fund": "🏦", "Orbital Rack": "🛰️", "Acquihire": "🤝", "GPU Futures": "📈",
    "Cloud Credits": "☁️", "Gray Market": "🕶️", "Datacenter Lease": "🏢", "Power Plant": "⚡",
    "Undersea Cable": "🌊", "Hype Podcast": "🎙️", "Benchmark Blitz": "🏆", "Vibes Consultant": "✨",
}

NEWS = [
    "Lab declares its model 'basically AGI', requests 10x more GPUs.",
    "Local power grid asks politely for a weekend off.",
    "Startup raises $2B seed round; owns one GPU and a dream.",
    "Analysts: AGI is 18 months away, for the fourth year running.",
    "CEO posts 'compute is all you need', orders more compute.",
    "Datacenter now visible from space. Neighbors no longer visible at all.",
    "Researchers propose a scaling law for scaling laws.",
    "Supply chain update: GPUs still back-ordered, vibes in stock.",
    "Board approves 'AGI by Q3' slide. Q3 unspecified.",
    "Cooling bill now exceeds GDP of a small island nation.",
]


def news_for_tick(t: int) -> str:
    return NEWS[(t // 45) % len(NEWS)]
