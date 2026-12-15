"""Fill missing Portuguese titles for catalogue issues and stamps."""

import mysql.connector
import argostranslate.translate as translate


DB_CONFIG = {
    "host": "127.0.0.1",
    "port": 3306,
    "database": "stamps_collection",
    "user": "root",
    "password": "",
}


def clean_translation(text: str) -> str:
    result = " ".join(text.strip().split())
    replacements = {
        "Correio aéreo": "Correio aéreo",
        "Cabo Verde": "Cabo Verde",
        "Portugal": "Portugal",
    }
    for source, target in replacements.items():
        result = result.replace(source, target)
    return result


def main() -> None:
    connection = mysql.connector.connect(**DB_CONFIG)
    cursor = connection.cursor(dictionary=True)

    cursor.execute("""
        SELECT title AS source_title FROM issue
        WHERE title IS NOT NULL AND title <> '' AND (title_pt IS NULL OR title_pt = '')
        UNION
        SELECT catalogue_name AS source_title FROM stamp
        WHERE catalogue_name IS NOT NULL AND catalogue_name <> '' AND (catalogue_name_pt IS NULL OR catalogue_name_pt = '')
    """)
    source_rows = cursor.fetchall()

    total = len(source_rows)
    translated = 0
    for index, row in enumerate(source_rows, start=1):
        source_title = str(row["source_title"]).strip()
        if not source_title:
            continue
        portuguese = clean_translation(translate.translate(source_title, "en", "pt"))

        cursor.execute("""
            UPDATE issue
            SET title_pt = %s
            WHERE title = %s AND (title_pt IS NULL OR title_pt = '')
        """, (portuguese, source_title))
        cursor.execute("""
            UPDATE stamp
            SET catalogue_name_pt = %s
            WHERE catalogue_name = %s AND (catalogue_name_pt IS NULL OR catalogue_name_pt = '')
        """, (portuguese, source_title))

        translated += 1
        if index % 100 == 0:
            connection.commit()
            print(f"Traduzidos {index}/{total}", flush=True)

    connection.commit()
    cursor.close()
    connection.close()
    print(f"Concluído: {translated} títulos únicos traduzidos.")


if __name__ == "__main__":
    main()
