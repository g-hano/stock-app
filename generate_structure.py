import os
import re

def create_structure_from_text(structure_text: str, root_dir="."):
    # Normalize lines and remove empty/comment lines
    lines = [
        re.sub(r"#.*", "", line.rstrip())  # remove comments
        for line in structure_text.splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]

    base_stack = []  # Keeps track of (indent_level, path)

    for line in lines:
        # Calculate indentation depth based on these characters
        indent_level = len(line) - len(line.lstrip(" │├└"))
        name = line.strip(" │├└─")

        # Determine parent directory based on indentation
        while base_stack and base_stack[-1][0] >= indent_level:
            base_stack.pop()

        # Build full path
        parent_dir = base_stack[-1][1] if base_stack else root_dir
        path = os.path.join(parent_dir, name.rstrip("/"))

        if name.endswith("/"):  # Directory
            os.makedirs(path, exist_ok=True)
            base_stack.append((indent_level, path))
        else:  # File
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                pass

    print(f"\n✅ Folder structure successfully created inside '{os.path.abspath(root_dir)}'.")


if __name__ == "__main__":
    structure = r"""
logistics_system/
├── app.py                 # Main Flask application
├── models.py              # Database models
├── auth.py                # Authentication routes
├── admin.py               # Admin dashboard routes
├── products.py            # Product management routes
├── sales.py               # Sales management routes
├── reports.py             # Report generation routes
├── templates/             # HTML templates
│   ├── base.html
│   ├── login.html
│   ├── dashboard.html
│   ├── admin/
│   │   ├── dashboard.html
│   │   ├── users.html
│   │   └── add_user.html
│   ├── products/
│   │   ├── entry.html
│   │   ├── exit.html
│   │   └── list.html
│   └── reports/
│       ├── sales.html
│       └── profits.html
├── static/                # CSS, JS, images
└── requirements.txt       # Python dependencies
"""
    create_structure_from_text(structure)
