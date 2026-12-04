"""Romantic ASCII art chapters inspired by Dhiraj's letters to Shruti."""

from scenes.chapter1_heart import ChapterHeart
from scenes.chapter2_beach import ChapterBeach
from scenes.chapter3_garden import ChapterGarden
from scenes.chapter4_cupcake import ChapterCupcake
from scenes.chapter5_finale import ChapterFinale

ALL_SCENES = [
    ChapterHeart,
    ChapterBeach,
    ChapterGarden,
    ChapterCupcake,
    ChapterFinale,
]

__all__ = ["ALL_SCENES"]
