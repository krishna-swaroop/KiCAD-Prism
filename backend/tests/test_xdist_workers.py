import os
import unittest
from unittest import mock

from tests.support.workers import GIB, auto_workers, machine_workers


class AutoWorkersTest(unittest.TestCase):
    def test_a_laptop_is_capped_by_memory(self):
        self.assertEqual(auto_workers(10, 16 * GIB), 4)

    def test_a_ci_runner_keeps_a_worker_per_cpu(self):
        # A 16 GB runner reports slightly less than 16 GiB.
        self.assertEqual(auto_workers(4, int(15.6 * GIB)), 4)

    def test_a_large_machine_is_capped_by_cpus(self):
        self.assertEqual(auto_workers(8, 64 * GIB), 8)

    def test_there_is_always_one_worker(self):
        self.assertEqual(auto_workers(2, GIB), 1)

    def test_the_xdist_override_wins(self):
        with mock.patch.dict(os.environ, {"PYTEST_XDIST_AUTO_NUM_WORKERS": "9"}):
            self.assertIsNone(machine_workers())


if __name__ == "__main__":
    unittest.main()
