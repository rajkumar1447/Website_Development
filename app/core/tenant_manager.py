# Import Necessary Libraries
from sqlalchemy import create_engine, text
from app.core.config import settings
from urllib.parse import quote_plus
from app.core.database import get_master_db
from app.tenant.models import Base
from app.core.database import get_tenant_engine


# Function to seed tenant database with products based on selected subcategory
def seed_tenant_data(tenant_db: str, subcategory_id: int):

    master_db = next(get_master_db())
    try:
        products = master_db.execute(text("""
            SELECT id, name, title, mrp, special_price, stock_count, image_url
            FROM products WHERE sub_category_id = :subcat_id LIMIT 50
        """), {"subcat_id": subcategory_id}).fetchall()
    finally:
        master_db.close()

    engine = get_tenant_engine(tenant_db)

    # Create tables from models
    Base.metadata.create_all(bind=engine)

    with engine.connect() as conn:
        for product in products:
            conn.execute(text("""
                INSERT INTO products (id, sub_category_id, name, title, mrp_price, special_price, stock_count, image_url)
                VALUES (:id, :subcat_id, :name, :title, :mrp, :special, :stock, :image)
                ON DUPLICATE KEY UPDATE stock_count = VALUES(stock_count)
            """), {
                "id": product[0], 
                "subcat_id": subcategory_id,
                "name": product[1], 
                "title": product[2],
                "mrp": float(product[3] or 0), 
                "special": float(product[4] or 0),
                "stock": int(product[5] or 0), 
                "image": product[6] or ""
            })
        conn.commit()

    print(f"SEED COMPLETE: {tenant_db} - {len(products)} products")
