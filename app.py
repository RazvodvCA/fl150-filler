import os
import re
import json
import pypdf
from pypdf.generic import NameObject
from flask import Flask, render_template, request, send_file, jsonify, abort

app = Flask(__name__)

# Load the form schema to validate fields
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), 'form_schema.json')
with open(SCHEMA_PATH, 'r', encoding='utf-8') as f:
    form_schema = json.load(f)

# Helper to validate that a string contains only digits and optionally a single dot
# Commas, dollar signs, and other punctuation are strictly prohibited as a security measure.
NUMERIC_RE = re.compile(r'^\d*(\.\d+)?$')

def parse_amount(val):
    if not val:
        return 0.0
    val_str = str(val).strip()
    if not NUMERIC_RE.match(val_str):
        raise ValueError(f"Invalid numeric value: '{val}'. Only digits and dot separator are permitted.")
    return float(val_str) if val_str else 0.0

def format_amount(val):
    # If 0, return empty string or '0.00' to keep the PDF clean
    if val == 0.0:
        return ""
    return f"{val:.2f}"

@app.route('/')
def index():
    return render_template('index.html', schema=form_schema)

@app.route('/generate-pdf', methods=['POST'])
def generate_pdf():
    try:
        data = request.form
        
        # Determine the target mode: estimated, actual, proposed
        target_mode = data.get('target_mode', 'estimated') # default to estimated
        if target_mode not in ['estimated', 'actual', 'proposed']:
            target_mode = 'estimated'
            
        # --- 1. Home Expenses (dynamic, up to 10 homes) ---
        homes = []
        # We look for home fields in the request
        # Each home will have fields like: home_type_N, rent_amount_N, mort_1_prin_N, etc.
        # N goes from 1 to 10
        for i in range(1, 11):
            home_type = data.get(f'home_type_{i}')
            if not home_type:
                # Home 1 is always required/present by default, others are optional
                if i == 1:
                    home_type = 'rent'
                else:
                    continue
            
            try:
                home_data = {
                    "type": home_type,
                    "rent_amount": parse_amount(data.get(f'home_rent_amount_{i}', '0')),
                    "mort_1_prin": parse_amount(data.get(f'home_mort_1_prin_{i}', '0')),
                    "mort_1_int": parse_amount(data.get(f'home_mort_1_int_{i}', '0')),
                    "mort_2_prin": parse_amount(data.get(f'home_mort_2_prin_{i}', '0')),
                    "mort_2_int": parse_amount(data.get(f'home_mort_2_int_{i}', '0')),
                    "taxes": parse_amount(data.get(f'home_taxes_{i}', '0')),
                    "insurance": parse_amount(data.get(f'home_insurance_{i}', '0')),
                    # Maintenance
                    "pest": parse_amount(data.get(f'home_pest_{i}', '0')),
                    "alarm": parse_amount(data.get(f'home_alarm_{i}', '0')),
                    "maint": parse_amount(data.get(f'home_maint_{i}', '0')),
                    "landscaping": parse_amount(data.get(f'home_landscaping_{i}', '0')),
                    "pool": parse_amount(data.get(f'home_pool_{i}', '0')),
                    "dues": parse_amount(data.get(f'home_dues_{i}', '0'))
                }
                homes.append(home_data)
            except ValueError as ve:
                return jsonify({"error": f"Home {i}: {str(ve)}"}), 400

        # Enforce limit of 10 homes
        if len(homes) > 10:
            return jsonify({"error": "Cannot submit more than 10 homes."}), 400

        # Conduct Home Arithmetic
        total_rent_mort_amount = 0.0
        total_mort_principal = 0.0
        total_mort_interest = 0.0
        total_property_taxes = 0.0
        total_home_insurance = 0.0
        total_home_maintenance = 0.0
        
        has_rent = False
        has_mortgage = False
        
        for h in homes:
            if h["type"] == "rent":
                total_rent_mort_amount += h["rent_amount"]
                has_rent = True
            elif h["type"] == "mortgage":
                # Mortgage amount is sum of principal and interest (1st and 2nd)
                mort_sum = h["mort_1_prin"] + h["mort_1_int"] + h["mort_2_prin"] + h["mort_2_int"]
                total_rent_mort_amount += mort_sum
                total_mort_principal += h["mort_1_prin"] + h["mort_2_prin"]
                total_mort_interest += h["mort_1_int"] + h["mort_2_int"]
                has_mortgage = True
            
            total_property_taxes += h["taxes"]
            total_home_insurance += h["insurance"]
            
            # Maintenance subtotal per home
            total_home_maintenance += (h["pest"] + h["alarm"] + h["maint"] + 
                                       h["landscaping"] + h["pool"] + h["dues"])

        # --- 3. Standard Category Expenses (Schema-based) ---
        category_sums = {}
        # Parse fields from form_schema.json
        for section in form_schema["sections"]:
            sec_key = section["key"]
            if sec_key == "paid_by_others":
                # Handle separately
                continue
            
            sec_sum = 0.0
            for field in section["fields"]:
                field_key = field["key"]
                # Form fields in HTML will have format: category__{field_key}__{mode}
                # e.g., category__medical_doctors_hospitals__estimated
                input_name = f"category__{field_key}__{target_mode}"
                val_str = data.get(input_name, '0')
                try:
                    val_num = parse_amount(val_str)
                    sec_sum += val_num
                except ValueError as ve:
                    return jsonify({"error": f"Field '{field['label']}': {str(ve)}"}), 400
            
            category_sums[sec_key] = sec_sum

        # --- 4. Other Monthly Expenses (Dynamic, up to 25 lines) ---
        other_expenses = []
        other_sum = 0.0
        mode_short = 'est' if target_mode == 'estimated' else ('act' if target_mode == 'actual' else 'prop')
        
        # Other expenses come as: other_desc_N and other_amount_est_N / other_amount_act_N / other_amount_prop_N
        # N goes from 1 to 25
        for i in range(1, 26):
            desc = data.get(f'other_desc_{i}', '').strip()
            amount_str = data.get(f'other_amount_{mode_short}_{i}', '0')
            
            if not desc and (amount_str == '0' or not amount_str):
                continue
                
            try:
                amount_num = parse_amount(amount_str)
                other_expenses.append({"desc": desc, "amount": amount_num})
                other_sum += amount_num
            except ValueError as ve:
                return jsonify({"error": f"Other Expense Row {i}: {str(ve)}"}), 400
                
        # Enforce limit of 25 lines
        if len(other_expenses) > 25:
            return jsonify({"error": "Cannot submit more than 25 other expense lines."}), 400

        # --- 5. Installment Debts (Dynamic, up to 50 lines) ---
        installment_debts = []
        debts_monthly_sum = 0.0
        # Installment debts come as: debt_paid_to_N, debt_for_N, debt_monthly_N, debt_balance_N, debt_date_N
        # N goes from 1 to 50
        for i in range(1, 51):
            paid_to = data.get(f'debt_paid_to_{i}', '').strip()
            debt_for = data.get(f'debt_for_{i}', '').strip()
            monthly_str = data.get(f'debt_monthly_{i}', '0')
            balance_str = data.get(f'debt_balance_{i}', '0')
            last_date = data.get(f'debt_date_{i}', '').strip()
            
            if not paid_to and not debt_for and (monthly_str == '0' or not monthly_str) and (balance_str == '0' or not balance_str) and not last_date:
                continue
                
            try:
                monthly_num = parse_amount(monthly_str)
                balance_num = parse_amount(balance_str)
                installment_debts.append({
                    "paid_to": paid_to,
                    "for": debt_for,
                    "monthly": monthly_num,
                    "balance": balance_num,
                    "date": last_date
                })
                debts_monthly_sum += monthly_num
            except ValueError as ve:
                return jsonify({"error": f"Installment Debt Row {i}: {str(ve)}"}), 400
                
        # Enforce limit of 50 lines
        if len(installment_debts) > 50:
            return jsonify({"error": "Cannot submit more than 50 installment debt lines."}), 400

        # --- 6. Total Calculations & Paid by Others ---
        paid_by_others = 0.0
        try:
            paid_by_others_str = data.get(f'category__amount_of_expenses_paid_by_others__{target_mode}', '0')
            paid_by_others = parse_amount(paid_by_others_str)
        except ValueError as ve:
            return jsonify({"error": f"Paid by Others: {str(ve)}"}), 400

        # Summarize Other subtotal:
        # Sum of standard 'other' fields in ODS (cleaning, grooming, pets, furniture, computer, child allowance, babysitting)
        # plus the custom other expenses
        standard_other_sum = category_sums.get('other', 0.0)
        total_other_expenses = standard_other_sum + other_sum

        # Calculate Grand Total (13r)
        # Sum of all sections:
        # 13a1 (Rent/Mortgage) + 13a2 (Taxes) + 13a3 (Insurance) + 13a4 (Maintenance)
        # + 13b (Healthcare) + 13c (Childcare) + 13d (Groceries) + 13e (Eating out)
        # + 13f (Utilities) + 13g (Telephone) + 13h (Laundry) + 13i (Clothes)
        # + 13j (Education) + 13k (Entertainment) + 13l (Auto) + 13m (Insurance)
        # + 13n (Savings) + 13o (Charitable) + 13p (Installment payments) + 13q (Other)
        grand_total = (
            total_rent_mort_amount + 
            total_property_taxes + 
            total_home_insurance + 
            total_home_maintenance + 
            category_sums.get('healthcare', 0.0) + 
            category_sums.get('childcare', 0.0) + 
            category_sums.get('groceries', 0.0) + 
            category_sums.get('eatingout', 0.0) + 
            category_sums.get('utilities', 0.0) + 
            category_sums.get('telephone', 0.0) + 
            category_sums.get('laundry', 0.0) + 
            category_sums.get('clothes', 0.0) + 
            category_sums.get('education', 0.0) + 
            category_sums.get('entertainment', 0.0) + 
            category_sums.get('auto', 0.0) + 
            category_sums.get('insurance', 0.0) + 
            category_sums.get('savings', 0.0) + 
            category_sums.get('charitable', 0.0) + 
            debts_monthly_sum + 
            total_other_expenses
        )

        # --- 7. Fill the PDF ---
        pdf_path = os.path.join(os.path.dirname(__file__), 'assets', 'fl150.pdf')
        reader = pypdf.PdfReader(pdf_path)
        writer = pypdf.PdfWriter()
        writer.append(reader)
        
        # Map values to Page 3 fields
        pdf_fields = {}
        
        # (a) Target Mode Checkbox
        if target_mode == 'estimated':
            pdf_fields['FL-150[0].Page3[0].List13[0].MonthEx_cb[0]'] = NameObject('/1')
        elif target_mode == 'actual':
            pdf_fields['FL-150[0].Page3[0].List13[0].MonthEx_cb[1]'] = NameObject('/3')
        elif target_mode == 'proposed':
            pdf_fields['FL-150[0].Page3[0].List13[0].MonthEx_cb[2]'] = NameObject('/5')
            
        # (b) Home Checkboxes
        if has_rent:
            pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L1[0].CBChoice1_cb[0]'] = NameObject('/1')
        if has_mortgage:
            pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L1[0].CBChoice1_cb1[0]'] = NameObject('/1')
            
        # (c) Home Amounts
        pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L1[0].EXPN[0]'] = format_amount(total_rent_mort_amount)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L1[0].List[0].L1[0].MortPrin[0]'] = format_amount(total_mort_principal)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L1[0].List[0].L2[0].MortInt[0]'] = format_amount(total_mort_interest)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L2[0].EXPN[0]'] = format_amount(total_property_taxes)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L3[0].EXPN[0]'] = format_amount(total_home_insurance)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li1[0].List[0].L4[0].EXPN[0]'] = format_amount(total_home_maintenance)

        # (d) Standard Categories
        pdf_fields['FL-150[0].Page3[0].List13[0].Li2[0].EXPN[0]'] = format_amount(category_sums.get('healthcare', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li3[0].EXPN[0]'] = format_amount(category_sums.get('childcare', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li4[0].EXPN[0]'] = format_amount(category_sums.get('groceries', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li5[0].EXPN[0]'] = format_amount(category_sums.get('eatingout', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li6[0].EXPN[0]'] = format_amount(category_sums.get('utilities', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li7[0].EXPN[0]'] = format_amount(category_sums.get('telephone', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li8[0].EXPN[0]'] = format_amount(category_sums.get('laundry', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li9[0].EXPN[0]'] = format_amount(category_sums.get('clothes', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li10[0].EXPN[0]'] = format_amount(category_sums.get('education', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li11[0].EXPN[0]'] = format_amount(category_sums.get('entertainment', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li12[0].EXPN[0]'] = format_amount(category_sums.get('auto', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li13[0].EXPN[0]'] = format_amount(category_sums.get('insurance', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li14[0].EXPN[0]'] = format_amount(category_sums.get('savings', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li15[0].EXPN[0]'] = format_amount(category_sums.get('charitable', 0.0))
        pdf_fields['FL-150[0].Page3[0].List13[0].Li16[0].EXPN[0]'] = format_amount(debts_monthly_sum)
        
        # (e) Other Expenses (13q)
        other_desc_list = [h["desc"] for h in other_expenses if h["desc"]]
        other_label = "Grooming, pets, furniture, cleaning, and other expenses"
        if other_desc_list:
            # Create a nice summary of custom other descriptions if any
            joined_desc = ", ".join(other_desc_list)
            # Truncate if too long for PDF field
            if len(joined_desc) > 80:
                joined_desc = joined_desc[:77] + "..."
            other_label = f"Personal/household: {joined_desc}"
            
        pdf_fields['FL-150[0].Page3[0].List13[0].Li17[0].FillText1[0]'] = other_label
        pdf_fields['FL-150[0].Page3[0].List13[0].Li17[0].EXPN[0]'] = format_amount(total_other_expenses)

        # (f) Grand Total & Paid by Others (13r & 13s)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li18[0].TOTAL[0]'] = format_amount(grand_total)
        pdf_fields['FL-150[0].Page3[0].List13[0].Li19[0].EXPNother[0]'] = format_amount(paid_by_others)

        # (g) Section 14 (Installment Debts)
        # We fill first 5 rows normally
        for idx in range(min(5, len(installment_debts))):
            d = installment_debts[idx]
            r_num = idx + 1
            # Field indices:
            # Paid to: TextField1, TextField3, TextField5, TextField7, TextField9
            # For: TextField2, TextField4, TextField6, TextField8, TextField10
            # Monthly: FillText1, FillText3, FillText5, FillText7, FillText9
            # Balance: FillText2, FillText4, FillText6, FillText8, FillText10
            # Date: DateField1, DateField2, DateField3, DateField4, DateField5
            
            p_to_key = f'FL-150[0].Page3[0].List14[0].L1[0].TextField{2 * r_num - 1}[0]'
            for_key = f'FL-150[0].Page3[0].List14[0].L1[0].TextField{2 * r_num}[0]'
            monthly_key = f'FL-150[0].Page3[0].List14[0].L1[0].FillText{2 * r_num - 1}[0]'
            balance_key = f'FL-150[0].Page3[0].List14[0].L1[0].FillText{2 * r_num}[0]'
            date_key = f'FL-150[0].Page3[0].List14[0].L1[0].DateField{r_num}[0]'
            
            pdf_fields[p_to_key] = d["paid_to"]
            pdf_fields[for_key] = d["for"]
            pdf_fields[monthly_key] = format_amount(d["monthly"])
            pdf_fields[balance_key] = format_amount(d["balance"])
            pdf_fields[date_key] = d["date"]

        # Handling Row 6 (grouping remaining debts if > 6)
        if len(installment_debts) == 6:
            d = installment_debts[5]
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].TextField11[0]'] = d["paid_to"]
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].TextField12[0]'] = d["for"]
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].FillText11[0]'] = format_amount(d["monthly"])
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].FillText12[0]'] = format_amount(d["balance"])
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].DateField6[0]'] = d["date"]
        elif len(installment_debts) > 6:
            # Sum up remaining debts starting from index 5
            rem_monthly_sum = sum(d["monthly"] for d in installment_debts[5:])
            rem_balance_sum = sum(d["balance"] for d in installment_debts[5:])
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].TextField11[0]'] = "Grouped Remaining Debts (see details)"
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].TextField12[0]'] = "Various"
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].FillText11[0]'] = format_amount(rem_monthly_sum)
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].FillText12[0]'] = format_amount(rem_balance_sum)
            pdf_fields['FL-150[0].Page3[0].List14[0].L1[0].DateField6[0]'] = ""

        # Update the form field values (Page index 2 is Page 3)
        writer.update_page_form_field_values(writer.pages[2], pdf_fields)

        # Set NeedAppearances to True to ensure rendering across PDF viewers
        if "/AcroForm" in writer._root_object:
            acro_form = writer._root_object["/AcroForm"].get_object()
            acro_form.update({
                NameObject("/NeedAppearances"): pypdf.generic.BooleanObject(True)
            })

        # Save the filled PDF to a temporary buffer and return it
        output_dir = os.path.join(os.path.dirname(__file__), 'tmp')
        os.makedirs(output_dir, exist_ok=True)
        output_pdf_path = os.path.join(output_dir, 'fl150-sec13-filled.pdf')
        
        with open(output_pdf_path, 'wb') as f_out:
            writer.write(f_out)
            
        return send_file(
            output_pdf_path,
            as_attachment=True,
            download_name='fl150-sec13-filled.pdf',
            mimetype='application/pdf'
        )
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"An error occurred while generating PDF: {str(e)}"}), 500

if __name__ == '__main__':
#    app.run(host='0.0.0.0', port=5000, debug=True)
    port = int(os.environ.get("PORT", 5000))
    app.run(host='0.0.0.0', port=port, debug=False)
