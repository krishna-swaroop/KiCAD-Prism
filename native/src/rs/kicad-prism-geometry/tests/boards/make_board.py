"""Makes kicad8.kicad_pcb and kicad10.kicad_pcb: one small board, written by two KiCad versions.

Only needed to change the board. With KiCad 8's Python, then KiCad 10's:

    python make_board.py new kicad8.kicad_pcb
    python make_board.py resave kicad8.kicad_pcb kicad10.kicad_pcb
"""

import sys

import pcbnew
from pcbnew import EDA_ANGLE, VECTOR2I, F_Cu, In1_Cu, In2_Cu, B_Cu, FromMM


def at(x, y):
    return VECTOR2I(FromMM(x), FromMM(y))


def new(path):
    board = pcbnew.CreateEmptyBoard()
    board.SetCopperLayerCount(4)
    nets = {}
    for name in ("GND", "SIG"):
        nets[name] = pcbnew.NETINFO_ITEM(board, name)
        board.Add(nets[name])

    def add(item, net=None):
        board.Add(item)
        if net:
            item.SetNet(nets[net])
        return item

    def edge(shape, start, end, mid=None):
        item = pcbnew.PCB_SHAPE(board, shape)
        item.SetLayer(pcbnew.Edge_Cuts)
        item.SetWidth(FromMM(0.1))
        if mid:
            item.SetArcGeometry(at(*start), at(*mid), at(*end))
        else:
            item.SetStart(at(*start))
            item.SetEnd(at(*end))
        board.Add(item)

    # 20 x 12 mm with one corner of 2 mm radius.
    line, arc = pcbnew.SHAPE_T_SEGMENT, pcbnew.SHAPE_T_ARC
    edge(line, (10, 10), (28, 10))
    edge(arc, (28, 10), (30, 12), (29.414214, 10.585786))
    edge(line, (30, 12), (30, 22))
    edge(line, (30, 22), (10, 22))
    edge(line, (10, 22), (10, 10))

    part = pcbnew.FOOTPRINT(board)
    part.SetReference("J1")
    part.SetValue("TEST")
    board.Add(part)
    for number, shape, x, net in (("1", pcbnew.PAD_SHAPE_ROUNDRECT, 0, "SIG"), ("2", pcbnew.PAD_SHAPE_OVAL, 3, "GND")):
        pad = pcbnew.PAD(part)
        pad.SetNumber(number)
        pad.SetShape(shape)
        pad.SetSize(at(1.2, 2))
        if number == "2":
            pad.SetAttribute(pcbnew.PAD_ATTRIB_PTH)
            pad.SetLayerSet(pcbnew.PAD.PTHMask())
            pad.SetDrillShape(pcbnew.PAD_DRILL_SHAPE_OBLONG)
            pad.SetDrillSize(at(0.6, 1.2))
        else:
            pad.SetAttribute(pcbnew.PAD_ATTRIB_SMD)
            pad.SetLayerSet(pcbnew.PAD.SMDMask())
            pad.SetRoundRectRadiusRatio(0.25)
        part.Add(pad)
        pad.SetFPRelativePosition(at(x, 0))
        pad.SetNet(nets[net])
    part.SetPosition(at(14, 16))
    part.SetOrientation(EDA_ANGLE(30, pcbnew.DEGREES_T))

    track = add(pcbnew.PCB_TRACK(board), "SIG")
    track.SetStart(at(14, 16))
    track.SetEnd(at(14, 13))
    curve = add(pcbnew.PCB_ARC(board), "SIG")
    curve.SetStart(at(14, 13))
    curve.SetMid(at(14.292893, 12.292893))
    curve.SetEnd(at(15, 12))
    last = add(pcbnew.PCB_TRACK(board), "SIG")
    last.SetStart(at(15, 12))
    last.SetEnd(at(24, 12))
    for item in (track, curve, last):
        item.SetLayer(F_Cu)
        item.SetWidth(FromMM(0.3))
    for x, layers in ((24, (F_Cu, B_Cu)), (26, (F_Cu, In1_Cu))):
        via = add(pcbnew.PCB_VIA(board), "SIG")
        via.SetPosition(at(x, 12 if x == 24 else 14))
        if layers[1] != B_Cu:
            via.SetViaType(pcbnew.VIATYPE_BLIND_BURIED)
        via.SetLayerPair(*layers)
        via.SetDrill(FromMM(0.3))
        via.SetWidth(FromMM(0.6))

    for layer in (In1_Cu, In2_Cu):
        zone = add(pcbnew.ZONE(board), "GND")
        zone.SetLayer(layer)
        zone.SetLocalClearance(FromMM(0.3))
        zone.SetCornerSmoothingType(pcbnew.ZONE_SETTINGS.SMOOTHING_FILLET)
        zone.SetCornerRadius(FromMM(1))
        outline = zone.Outline()
        outline.NewOutline()
        for x, y in ((11, 11), (28, 11), (28, 21), (11, 21)):
            outline.Append(FromMM(x), FromMM(y))
    pcbnew.SaveBoard(path, board)
    board = pcbnew.LoadBoard(path)  # KiCad 8's filler crashes on a board that was never loaded
    pcbnew.ZONE_FILLER(board).Fill(board.Zones())
    pcbnew.SaveBoard(path, board)


def resave(source, path):
    pcbnew.SaveBoard(path, pcbnew.LoadBoard(source))


{"new": new, "resave": resave}[sys.argv[1]](*sys.argv[2:])
