"""
Generates warm, human-sounding Neural TTS narration MP3s for all 8 chapters
of the INTERRELATIVITY Guided Cosmic Tour using Microsoft Neural voices.
"""
import asyncio
import os
import edge_tts

VOICES = {
    "andrew": "en-US-AndrewMultilingualNeural",
    "ava": "en-US-AvaMultilingualNeural",
}

CHAPTERS = [
    (
        "tour-1",
        "Chapter one: Our Observable Universe and the Cosmic Web. "
        "We begin at the grandest scale imaginable, ninety-three billion light-years across. "
        "Every glowing node you see is a galaxy supercluster woven along invisible dark-matter filaments inside our cosmic horizon. "
        "Whenever you're ready, try dragging the Cosmic Epoch slider to rewind space all the way back toward the Big Bang.",
    ),
    (
        "tour-2",
        "Chapter two: Eternal Inflation and Pocket Universes. "
        "Zooming even farther out, Eternal Inflation proposes that our entire cosmos is just one calm bubble condensed within an endlessly inflating vacuum, "
        "surrounded by other pocket universes with completely different constants of nature. "
        "You can click any floating bubble universe in 3D to compare its physics with ours.",
    ),
    (
        "tour-3",
        "Chapter three: Inside our home, the Milky Way. "
        "Diving into a single cosmic filament brings us to the Milky Way, a barred spiral of up to four hundred billion stars. "
        "Notice the ghostly violet sphere surrounding the disk. That is an invisible dark-matter halo whose gravity keeps outer stars from flinging off into space. "
        "Check the Rotation Curve chart in the Science Guide to see how astronomers discovered it.",
    ),
    (
        "tour-4",
        "Chapter four: Messier 87 and its relativistic plasma jet. "
        "Not all galaxies are flat spirals. Supergiant elliptical galaxy Messier 87 holds trillions of ancient stars, "
        "and at its heart sits a six-and-a-half-billion-solar-mass black hole blasting a beam of plasma five thousand light-years long at ninety-nine percent the speed of light. "
        "You can switch between five galaxies or enter 3D Cluster View to fly among all of them.",
    ),
    (
        "tour-5",
        "Chapter five: General Relativity — how mass curves space and traps light. "
        "Einstein revealed that gravity is not an invisible tether, it is geometry. "
        "Here, a supermassive black hole plunges the fabric of spacetime into a steep funnel, whipping gas into a glowing accretion disk and bending passing starlight along curved geodesics. "
        "Notice how the approaching side of the disk glows brighter and bluer than the receding side due to relativistic Doppler beaming.",
    ),
    (
        "tour-6",
        "Chapter six: Gravitational Time Dilation. "
        "We have brought our telemetry probe down to just one point two five Schwarzschild radii from the Event Horizon. "
        "Compare the two live clocks in your control dock. Deep inside a gravity well, time itself ticks less than half as fast as it does far away. "
        "Time is not a universal metronome; it is stretched by every planet, star, and black hole.",
    ),
    (
        "tour-7",
        "Chapter seven: Special Relativity, light speed, and Einstein's Light Clock. "
        "Even without gravity, motion transforms space and time. At eighty-seven percent the speed of light, "
        "the starfield bends forward into a glowing blue headlight cone, the spacecraft contracts to half its rest length, "
        "and the moving light-clock photon traces a longer diagonal path, cutting time's tick rate in half. "
        "Try launching the Alpha Centauri Twin Paradox trip to watch Earth and ship ages diverge live.",
    ),
    (
        "tour-8",
        "Chapter eight: Four-dimensional Light Cones and the Relativity of Now. "
        "Finally, witness space and time unified as a Minkowski Light Cone. "
        "With a Lorentz boost of sixty percent the speed of light, the pink plane of simultaneous now tilts sharply, "
        "proving that two distant events simultaneous for someone at rest actually occur in different orders for a moving traveler. "
        "Slide the Lorentz Boost control from negative to positive to flip the order of Events A and B in real time.",
    ),
]


async def generate_one(sem: asyncio.Semaphore, out_path: str, text: str, voice: str) -> None:
    if os.path.exists(out_path) and os.path.getsize(out_path) > 4096:
        print(f"Skipping existing {out_path}", flush=True)
        return
    async with sem:
        for attempt in range(1, 5):
            try:
                print(f"Generating {out_path} ({voice}, try {attempt})...", flush=True)
                comm = edge_tts.Communicate(text, voice=voice, rate="-3%")
                await comm.save(out_path)
                size = os.path.getsize(out_path)
                if size > 4096:
                    print(f"Done {out_path} ({size} bytes)", flush=True)
                    await asyncio.sleep(0.5)
                    return
            except Exception as err:
                print(f"Retry {attempt} for {out_path}: {err}", flush=True)
                if os.path.exists(out_path) and os.path.getsize(out_path) < 4096:
                    os.remove(out_path)
                await asyncio.sleep(2.0 * attempt)
        raise RuntimeError(f"Failed to generate {out_path} after 4 attempts")


async def main() -> None:
    root = os.path.join("public", "audio", "tour")
    sem = asyncio.Semaphore(2)
    tasks = []
    for key, voice in VOICES.items():
        out_dir = os.path.join(root, key)
        os.makedirs(out_dir, exist_ok=True)
        for stop_id, text in CHAPTERS:
            out_path = os.path.join(out_dir, f"{stop_id}.mp3")
            tasks.append(generate_one(sem, out_path, text, voice))
    await asyncio.gather(*tasks)
    print("All neural narration tracks generated successfully!", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
