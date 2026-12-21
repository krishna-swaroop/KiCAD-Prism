"""System Builder: systems of boards, devices and packages (``PRISM_SYSTEMS_ENABLED``).

``store`` keeps each system's working copy and its exported revisions, ``engine``
gathers what the Rust engine reads and asks it, ``worker`` runs that engine,
``access`` answers who may see a board or a system, and ``addables`` searches
what a system can place.
"""
