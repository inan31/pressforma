"""Check the physical black/clear relationship, not diagram styling."""
import importlib.util
import tempfile
import sys
import unittest
from pathlib import Path
import numpy as np

class FilmMasksTest(unittest.TestCase):
    def test_negative_is_complement_of_same_positive(self):
        with tempfile.TemporaryDirectory() as output:
            spec = importlib.util.spec_from_file_location('film_diagrams', Path(__file__).with_name('render-film-diagrams.py'))
            if spec is None or spec.loader is None:
                self.fail('Renderer could not be loaded')
            module = importlib.util.module_from_spec(spec)
            previous = sys.argv
            try:
                sys.argv = ['render-film-diagrams.py', output]
                spec.loader.exec_module(module)
            finally:
                sys.argv = previous
            positive = np.array(module.sheet('positive'))
            negative = np.array(module.sheet('negative'))
            self.assertTrue(np.array_equal(255 - positive, negative))
            self.assertTrue(np.any(positive == 0))
            self.assertTrue(np.any(positive == 255))

if __name__ == '__main__':
    unittest.main()