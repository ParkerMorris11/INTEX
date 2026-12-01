# Two original "people + hand" ideas, 64 grid.
# V1 "Many Hands": an open hand whose three middle fingers ARE the people (heads above fingertips).
def finger(x, top, w=8.4, bottom=44):
    r = w/2
    return f'M{x} {bottom}V{top+r}A{r} {r} 0 0 1 {x+w} {top+r}V{bottom}Z'
V1_PALM = ("M13 38C13 35 15.5 33.5 18 34.5L18.6 44H45.4L46.2 33C46.6 30.6 49.4 29.6 51.2 31.2"
           "C52.6 32.4 52.8 34 52.6 35.6L51 47C50.2 54.5 44 60 36.5 60H27.5C21 60 15.8 55.6 14.6 49.4Z")
V1_THUMB = "M15.2 47.5C11.5 45 8.5 41 7 36.5C6.3 34.4 8 32.6 10 33.4C12.6 34.4 15.4 37.8 17.6 41.4Z"
V1_F = [finger(18.6, 21), finger(27.8, 15), finger(37, 21)]
V1_H = [(22.8, 14.2, 4.3), (32, 8.2, 4.5), (41.2, 14.2, 4.3)]
# V2 "Side by Side": three equal people with linked arms (one continuous arm line), rising out of a cupped hand drawn from the right
def person2(cx, top):
    return f'<circle cx="{cx}" cy="{top}" r="4.4"/><path d="M{cx-4.6} {top+7}H{cx+4.6}L{cx+3.4} {top+24}H{cx-3.4}Z"/>'
V2_ARMS = "M6 27C10 24 14 23 18 24.5L46 24.5C50 23 54 24 58 27L56.5 30C53 28 50 27.6 46 29H18C14 27.6 11 28 7.5 30Z"
V2_HAND = ("M4 40C9 47 18 51 30 51C40 51 48 48.5 54 44C55.5 42.8 55.4 41 57 39.6C58.8 38 61.4 39.2 60.8 41.6"
           "C59.6 46.8 56 52.6 49 56.2C43 59.2 36.5 60 30 60C18.5 60 9.5 55 4.6 47.4C3.4 45.2 2.8 41.4 4 40Z")
# --- refined V1 ---
V1R_PALM = "M14.6 43H50.6L50.2 47.6C49.4 55 43.6 60.4 36.4 60.4H27.6C21 60.4 15.8 55.8 15 49.6Z"
V1R_PINKY = '<path transform="rotate(9 50 44)" d="M46.4 46V30.6A3.5 3.5 0 0 1 53.4 30.6V46Z"/>'
V1R_THUMB = "M16.6 50C12.4 47.4 9 43 7.4 38.2C6.7 36 8.5 34.2 10.6 35C13.4 36.2 16.4 39.8 18.8 43.6Z"
