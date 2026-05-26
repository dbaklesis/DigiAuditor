import re
from playwright.sync_api import Playwright, sync_playwright, expect


def run(playwright: Playwright) -> None:
    browser = playwright.chromium.launch(headless=False)
    context = browser.new_context()
    page = context.new_page()
    page.goto("http://localhost:3000/")
    page.get_by_text("Drag & drop audit files hereSupports .txt, .md, .csv, .json, .docx notes").click()
    page.locator("body").set_input_files("Raw Data.txt")
    page.get_by_role("button", name="Analyze Notes & Generate").click()

    # ---------------------
    context.close()
    browser.close()


with sync_playwright() as playwright:
    run(playwright)
