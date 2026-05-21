import json
import os
from playwright.sync_api import sync_playwright

# Configuration
JSON_FILE = 'audit_findings.json'
BASE_URL = "https://gsis.gr/" # Change to your actual portal

def load_findings():
    """Reads the JSON file exported from your Google Sheet."""
    if not os.path.exists(JSON_FILE):
        print(f"Error: {JSON_FILE} not found. Please export it from Google Sheets first.")
        return []
    with open(JSON_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def fill_audit_form():
    findings = load_findings()
    if not findings:
        return

    with sync_playwright() as p:
        # slow_mo: adds a delay (ms) so the older PC can keep up with the browser
        # headless=False: allows you to watch it work. Change to True to save RAM.
        browser = p.chromium.launch(headless=False, slow_mo=1000)
        context = browser.new_context()
        page = context.new_page()

        try:
            print("Navigating to portal...")
            page.goto(BASE_URL)


            page.get_by_role("link", name="ΕΙΣΟΔΟΣ TaxisNet", exact=True).click()

            # Enter username, password and wait untill buttn ΣΥΝΔΕΣΗ is presed
            #page.get_by_role("button", name="ΣΥΝΔΕΣΗ").wait_for(state="attached", timeout=0)
            #page.get_by_role("button", name="ΣΥΝΔΕΣΗ").click()
            while True:

                print("Waiting for login button press...")

                button = page.locator("[name='btn_login']")

                button.wait_for(state="visible", timeout=0)

                page.evaluate("""
                () => new Promise(resolve => {
                    const el = document.querySelector("[name='btn_login']");
                    if (!el) return;

                    el.addEventListener("click", resolve, { once: true });
                })
                """)

                try:
                    page.wait_for_url("**/mytaxisnet/protected/home.htm*", timeout=10000)
                    print("Login successful")
                    break

                except:
                    print("Login failed, waiting again...")

            # Navigate to main maenu Οφειλές
            page.get_by_role("link", name="Προσωπ.Πληρ/ση", exact=True).click()

            #page.wait_for_load_state("networkidle")
            # --- STEP 1: LOGIN ---
            # Replace these selectors with the ones from your portal
            #page.fill('input[name="username"]', "YOUR_USERNAME")
            #page.fill('input[name="password"]', "YOUR_PASSWORD")
            #page.click('button[type="submit"]')
            #page.wait_for_load_state("networkidle")
            print("Login successful.")

            # --- STEP 2: PROCESS EACH FINDING ---
            for finding in findings:
                finding_id = finding.get('id', 'Unknown ID')
                print(f"Processing {finding_id}...")

                try:
                    # Navigate to the "New Finding" page or click the Add button
                    # page.click('text="Add New Entry"') 

                    # Error handling: check for missing fields before filling
                    fields_to_fill = {
                        'textarea#evidence': finding.get('evidence'),
                        'textarea#justification': finding.get('justification'),
                        'textarea#action': finding.get('proposed_action'),
                        'input#department': finding.get('department'),
                        'input#risk': finding.get('risk_level')
                    }

                    for selector, value in fields_to_fill.items():
                        if value:
                            page.fill(selector, str(value))
                        else:
                            print(f"  Warning: Field {selector} is empty for {finding_id}. Skipping field.")

                    # Special handling for Clauses (joining list into a string)
                    clauses = finding.get('clauses', [])
                    if clauses:
                        page.fill('input#clauses_box', ", ".join(clauses))

                    # Select Category from dropdown
                    category = finding.get('category')
                    if category:
                        page.select_option('select#category_dropdown', label=category)

                    # --- STEP 3: SUBMIT OR SAVE ---
                    # page.click('button#submit_finding')
                    print(f"  Successfully prepared {finding_id} in the portal.")

                except Exception as e:
                    print(f"  Error processing {finding_id}: {e}")
                    continue # Move to the next finding even if this one fails

            print("\nAutomation complete. Review the browser before closing.")
            # Keep browser open for a few seconds to verify
            page.wait_for_timeout(5000)

        except Exception as global_error:
            print(f"A critical error occurred: {global_error}")
        finally:
            browser.close()

if __name__ == "__main__":
    fill_audit_form()