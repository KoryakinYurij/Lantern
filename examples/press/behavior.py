"""Browser verification for the built offline letterpress scene."""
import os
import pathlib
import sys
import unittest
from playwright.sync_api import sync_playwright

FILM = pathlib.Path(sys.argv.pop(1) if len(sys.argv)>1 else 'outputs/Workshop/v02/press-film.html').resolve()

class PressBehavior(unittest.TestCase):
    def test_press_contact_and_release_in_the_actual_player(self):
        self.assertTrue(FILM.is_file(), f'Built letterpress film missing: {FILM.name}')
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('LANTERN_CHROMIUM'), args=['--no-sandbox'])
            page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, offline=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(FILM.as_uri()+'#t=0')
            self.assertEqual(page.locator('#screen').evaluate('(c) => [c.width,c.height]'), [1080,1920])
            sample = lambda t: page.evaluate('(t) => window.LanternPlayer.seek(t)',t)
            dwell = sample(4.22)
            points = dwell['points']
            self.assertAlmostEqual(points['die.face'][1],points['ticket.seal'][1],delta=.2)
            self.assertAlmostEqual(points['die.face'][0],points['ticket.seal'][0],delta=.2)
            before, after = sample(3.90), sample(5.35)
            self.assertGreater(before['points']['ticket.seal'][1]-before['points']['die.face'][1],0)
            self.assertGreater(after['points']['ticket.seal'][1]-after['points']['die.face'][1],45)
            self.assertEqual(before['values']['paper.impression'],0)
            self.assertGreater(after['values']['paper.impression'],.96)
            self.assertGreater(after['points']['ticket.seal'][0],points['ticket.seal'][0])
            seek_back = sample(4.22)
            self.assertEqual(dwell,seek_back)
            # Exercise the actual touch controls, including running across the shot cut.
            sample(6.23)
            page.locator('#play').tap()
            page.wait_for_function('window.LanternPlayer.time() > 6.72')
            page.locator('#screen').tap()
            scene_time = page.evaluate('window.LanternPlayer.time()')
            self.assertGreater(scene_time,6.42)
            self.assertEqual(page.locator('#play').text_content(),'Play')
            page.locator('#seek').evaluate('(seek) => { seek.value = 8.61; seek.dispatchEvent(new Event("input")); }')
            self.assertAlmostEqual(page.evaluate('window.LanternPlayer.time()'),8.61,places=2)
            page.locator('#restart').tap()
            self.assertEqual(page.evaluate('window.LanternPlayer.time()'),0)
            self.assertEqual(errors,[])

if __name__ == '__main__':
    unittest.main()
