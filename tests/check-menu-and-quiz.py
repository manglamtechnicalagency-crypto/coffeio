"""Focused browser regression checks; run against the built Coffeio site."""
import argparse
import os
from contextlib import closing

from playwright.sync_api import expect, sync_playwright


def check(page, base):
    page.goto(base.rstrip("/") + "/#menu")
    menu = page.get_by_role("region", name="On the menu")
    for category in ("Hot coffee", "Cold drinks", "Food", "Desserts"):
        tab = menu.get_by_role("tab", name=category, exact=True)
        tab.click()
        panel = menu.get_by_role("tabpanel", name=category, exact=True)
        expect(panel).to_be_visible()
        tab_id = tab.get_attribute("id")
        panel_id = panel.get_attribute("id")
        assert tab_id and len(tab_id.split()) == 1
        assert panel_id and len(panel_id.split()) == 1
        expect(tab).to_have_attribute("aria-controls", panel_id)
        expect(panel).to_have_attribute("aria-labelledby", tab_id)

    for indices, category in [((0, 0, 1), "Hot coffee"), ((1, 1, 0), "Cold drinks")]:
        page.get_by_role("link", name="Quiz", exact=True).click()
        quiz = page.locator("#quiz")
        if quiz.get_by_role("button", name="Retake", exact=True).count():
            quiz.get_by_role("button", name="Retake", exact=True).click()
        for ix in indices:
            quiz.locator("fieldset .quiz-option").nth(ix).click()
        link = quiz.get_by_role("link", name="See on menu")
        link.focus()
        link.press("Enter")
        assert page.url.endswith("#menu")
        expect(menu).to_be_focused()
        expect(menu.get_by_role("tab", name=category)).to_have_attribute("aria-selected", "true")
        page.keyboard.press("Tab")
        assert page.evaluate("document.querySelector('#menu').contains(document.activeElement)")
        page.go_back()
        expect(page).to_have_url(base.rstrip("/") + "/#quiz")

    page.get_by_role("tab", name="Daily scratch").click()
    reward = page.locator(".scratch-reward")
    expect(reward).to_have_attribute("aria-hidden", "true")
    reward_title = reward.locator("h3").text_content()
    reward_code = reward.locator(".scratch-code").text_content()
    assert reward_code not in page.locator("#quiz").aria_snapshot()
    expect(page.get_by_role("button", name="Copy code")).to_have_count(0)
    page.get_by_role("button", name="Reveal today’s perk").press("Enter")
    expect(page.get_by_role("heading", name=reward_title, exact=True)).to_be_visible()
    expect(page.locator("#quiz [role=status]")).to_contain_text(reward_code)
    expect(page.get_by_role("button", name="Copy code")).to_be_visible()
    page.reload()
    page.get_by_role("tab", name="Daily scratch").click()
    expect(page.get_by_role("button", name="Copy code")).to_be_visible()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", nargs="?", default="http://127.0.0.1:8000")
    args = parser.parse_args()
    with sync_playwright() as p:
        with closing(p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)) as browser:
            for width, height in [(1280, 900), (390, 844)]:
                with closing(browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")) as ctx:
                    check(ctx.new_page(), args.url)
                    print(f"PASS {width}×{height}: tab ID references, match navigation, scratch reveal")
