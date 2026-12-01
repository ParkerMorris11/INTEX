# Original "people rising" mark, 64-unit grid. Built from simple geometry (circles + one symmetric
# body silhouette reused at 3 scales) and a plain flat palm band — not traced from the AI concept.
BODY = ("M0 30C-1.6 22 -3.2 17 -6.5 12.5C-8.6 9.6 -11 6.8 -12 4.2C-12.8 2.2 -10.6 0.6 -8.8 2"
        "C-6 4.4 -3 7.6 0 9.4C3 7.6 6 4.4 8.8 2C10.6 0.6 12.8 2.2 12 4.2"
        "C11 6.8 8.6 9.6 6.5 12.5C3.2 17 1.6 22 0 30Z")
def person(x, y, s, rot=0):
    # head sits above the body; y = top of the arms
    return (f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">'
            f'<circle cx="0" cy="-6.2" r="4.6"/><path d="{BODY}"/></g>')
LEFT   = lambda: person(15.5, 22, 0.72, -14)
CENTER = lambda: person(32, 12.5, 1.0, 0)
RIGHT  = lambda: person(48.5, 22, 0.72, 14)
# flat open palm: one thick upward curve with a rounded thumb on the right — no fingers
PALM = ("M5 46.5C12 53 22 56.5 33 56.5C42 56.5 49.5 53 54.5 47.5C55.6 46.2 56.6 44.6 57.6 43.2"
        "C58.6 41.8 60.8 42.4 60.4 44.4C59.4 49.6 55 55.4 47 59C41 61.6 35 62.2 29 61.8"
        "C19 61 10.5 57 5.6 51.2C4.2 49.6 3.8 47.6 5 46.5Z")
STRIPE = ("M10.5 61.2C17.5 65.6 26 67.6 34 67.4C42.5 67.2 49.6 64.4 54.6 60.2"
          "C55.8 59.2 57.4 60.4 56.4 61.8C51 68 42.8 71.4 34 71.6C25.4 71.8 16.6 69.2 9.8 63.4C8.6 62.4 9.2 60.6 10.5 61.2Z")
FIT = "translate(32 32) scale(0.875) translate(-32 -36.2)"
