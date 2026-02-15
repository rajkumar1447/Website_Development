# Import necessary libraries
import os
import json
from fastapi import APIRouter, Depends, HTTPException, Path, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import text
from app.core.database import get_tenant_db, get_master_db

router = APIRouter()
templates = Jinja2Templates(directory="app/templates")

# Helper function to resolve tenant database based on website slug
async def resolve_tenant(website: str, master_db=Depends(get_master_db)):
    result = master_db.execute(
        text("SELECT db_name FROM websites WHERE slug = :slug"),
        {"slug": website}
    ).fetchone()
    if not result:
        raise HTTPException(status_code=404, detail="Website not found")
    tenant_db = result[0]
    db_gen = get_tenant_db(tenant_db)
    db = next(db_gen)
    try:
        yield db
    finally:
        db.close()



# Function to get the homepage of the website which is present in the tenant db
@router.get("/{website}/", response_class=HTMLResponse)
async def tenant_home(request: Request, website: str, db=Depends(resolve_tenant)):
  
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    config_path = os.path.join(base_dir, "templates", "tenants", f"{website}.json")
    
    config = {}
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            config = json.load(f)
    else:
        # Default fallback if config missing
        config = {
            "theme": {"primary_color": "blue", "font_family": "Arial", "bg_color": "#f9f9f9"},
            "content": {"hero_headline": "Welcome", "hero_subheadline": "Great products"}
        }
        
        
    products = db.execute(text("""
        SELECT id, title, mrp_price, special_price, image_url 
        FROM products LIMIT 12
    """)).fetchall()
        
    featured_products = [{
        "id": row[0],
        "title": row[1] or f"Product {row[0]}",
        "price": float(row[3] or row[2] or 999),
        "image": row[4] or ""
    } for row in products]
        
        
    return templates.TemplateResponse("tenant_base.html", {
        "request": request,
        "website_title": website.replace("website_", "").replace("_", " ").title(),
        "website_slug": website,
        "config": config,    # AI Theme Data
        "products": products # DB Product Data
    })


# Function to get the product details which is present in the tenant db
@router.get("/{website}/product/{product_id}")
async def product_detail(website: str = Path(...), product_id: int = Path(...), db=Depends(resolve_tenant)):
    try:
        result = db.execute(text("SELECT id, title, mrp_price, special_price FROM products WHERE id = :id"), {"id": product_id}).fetchone()
        if result:
            return {"product": {
                "id": result[0],
                "title": result[1],
                "price": float(result[3] or 0)
            }}
        return {"error": "Product not found"}
    except:
        return {"error": "Product not found"}


# Function to add the product to the wishlist which is present in the tenant db
@router.post("/{website}/wishlist/{product_id}")
async def add_to_wishlist(website: str = Path(...), product_id: int = Path(...), db=Depends(resolve_tenant)):
    try:
        product_check = db.execute(text("SELECT id FROM products WHERE id = :pid"), {"pid": product_id}).fetchone()
        if not product_check:
            return {"error": "Product not found"}
        
        db.execute(text("""
            INSERT INTO wishlist (product_id, user_session) 
            VALUES (:pid, 'demo_session')
            ON DUPLICATE KEY UPDATE created_at = NOW()
        """), {"pid": product_id})
        db.commit()
        return {"success": True, "message": f"Added '{product_id}' to wishlist ✅"}
    except Exception as e:
        return {"error": str(e)}

# Function to get the wishlist items which is present in the tenant db
@router.get("/{website}/wishlist")
async def get_wishlist(website: str = Path(...), db=Depends(resolve_tenant)):
    try:
        result = db.execute(text("""
            SELECT w.id, w.product_id, w.created_at, p.title, p.mrp_price, p.image_url
            FROM wishlist w 
            JOIN products p ON w.product_id = p.id 
            WHERE w.user_session = 'demo_session'
            ORDER BY w.created_at DESC
        """)).fetchall()
        
        wishlist = []
        for row in result:
            wishlist.append({
                "wishlist_id": row[0],
                "product_id": row[1],
                "added_date": str(row[2]),
                "product": {
                    "title": row[3],
                    "price": float(row[4] or 0),
                    "image": row[5] or ""
                }
            })
        
        return {
            "wishlist": wishlist,
            "total_items": len(wishlist),
            "message": f"{len(wishlist)} items in wishlist"
        }
    except Exception as e:
        return {"wishlist": [], "total_items": 0, "error": str(e)}


# Function to remove the product from the wishlist which is present in the tenant db
@router.delete("/{website}/wishlist/{product_id}")
async def remove_from_wishlist(website: str = Path(...), product_id: int = Path(...), db=Depends(resolve_tenant)):
    try:
        deleted = db.execute(text("""
            DELETE FROM wishlist 
            WHERE product_id = :pid AND user_session = 'demo_session'
        """), {"pid": product_id}).rowcount
        
        db.commit()
        
        if deleted > 0:
            return {
                "success": True,
                "message": f"Removed '{product_id}' from wishlist",
                "product_id": product_id
            }
        else:
            return {
                "success": False,
                "message": f"Product '{product_id}' not in wishlist"
            }
    except Exception as e:
        return {"error": str(e)}


# Function to get the cart items which is present in the tenant db
@router.post("/{website}/cart/{product_id}")
async def add_to_cart(website: str = Path(...), product_id: int = Path(...), db=Depends(resolve_tenant)):
    try:
        product_check = db.execute(text("SELECT id FROM products WHERE id = :pid"), {"pid": product_id}).fetchone()
        if not product_check:
            return {"error": "Product not found"}
        
        # Add or update cart item
        db.execute(text("""
            INSERT INTO cart (product_id, user_session, quantity) 
            VALUES (:pid, 'demo_session', 1)
            ON DUPLICATE KEY UPDATE quantity = quantity + 1
        """), {"pid": product_id})
        db.commit()
        return {"success": True, "message": f"Added '{product_id}' to cart 🛒"}
    except Exception as e:
        return {"error": str(e)}

@router.get("/{website}/cart")
async def get_cart(website: str = Path(...), db=Depends(resolve_tenant)):
    try:
        result = db.execute(text("""
            SELECT c.id, c.product_id, c.quantity, c.created_at, 
                   p.title, p.mrp_price, p.image_url
            FROM cart c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_session = 'demo_session'
            ORDER BY c.created_at DESC
        """)).fetchall()
        
        cart_items = []
        for row in result:
            cart_items.append({
                "cart_id": row[0],
                "product_id": row[1],
                "quantity": row[2],
                "added_date": str(row[3]),
                "product": {
                    "title": row[4],
                    "price": float(row[5] or 0),
                    "image": row[6] or ""
                }
            })
        
        total = sum(item["quantity"] * item["product"]["price"] for item in cart_items)
        return {
            "cart": cart_items,
            "total_items": len(cart_items),
            "total_price": round(total, 2),
            "message": f"{len(cart_items)} items in cart"
        }
    except Exception as e:
        return {"cart": [], "total_items": 0, "error": str(e)}


# Function to remove the product from the cart which is present in the tenant db
@router.delete("/{website}/cart/{product_id}")
async def remove_from_cart(website: str = Path(...), product_id: int = Path(...), db=Depends(resolve_tenant)):
    try:
        deleted = db.execute(text("""
            DELETE FROM cart 
            WHERE product_id = :pid AND user_session = 'demo_session'
        """), {"pid": product_id}).rowcount
        
        db.commit()
        
        if deleted > 0:
            return {
                "success": True,
                "message": f"Removed '{product_id}' from cart 🗑️",
                "product_id": product_id
            }
        else:
            return {
                "success": False,
                "message": f"Product '{product_id}' not in cart"
            }
    except Exception as e:
        return {"error": str(e)}
    

# Function to get the checkout page which is present in the tenant db
@router.get("/{website}/checkout")
async def checkout_preview(website: str = Path(...), db=Depends(resolve_tenant)):
    try:
        result = db.execute(text("""
            SELECT c.product_id, c.quantity, p.title, p.mrp_price, p.image_url
            FROM cart c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_session = 'demo_session'
        """)).fetchall()
        
        if not result:
            return {"error": "Cart is empty", "ready_for_checkout": False}
        
        cart_items = []
        subtotal = 0
        
        for row in result:
            price = float(row[3] or 0)
            item_total = row[1] * price  
            subtotal += item_total
            
            cart_items.append({
                "product_id": row[0],
                "quantity": row[1],
                "product": {
                    "title": row[2],
                    "price": price,
                    "image": row[4] or ""
                },
                "total": item_total
            })
        
        tax = subtotal * 0.18  # 18% GST
        grand_total = subtotal + tax
        
        return {
            "cart_items": cart_items,
            "subtotal": round(subtotal, 2),
            "tax": round(tax, 2),
            "total": round(grand_total, 2),
            "ready_for_checkout": True,
            "message": f"Ready to checkout! Total: ₹{grand_total:.2f}"
        }
    except Exception as e:
        return {"error": str(e), "ready_for_checkout": False}

# Function to process the checkout which is present in the tenant db
@router.post("/{website}/checkout")
async def process_checkout(website: str = Path(...), db=Depends(resolve_tenant)):
    try:
        # Get cart items for order
        result = db.execute(text("""
            SELECT c.product_id, c.quantity, p.title, p.mrp_price
            FROM cart c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_session = 'demo_session'
        """)).fetchall()
        
        if not result:
            return {"error": "Cart is empty - nothing to checkout"}
        
        # Create order summary
        order_items = []
        subtotal = 0
        
        for row in result:
            price = float(row[3] or 0)
            item_total = row[1] * price
            subtotal += item_total
            
            order_items.append({
                "product_id": row[0],
                "title": row[2],
                "quantity": row[1],
                "price": price,
                "total": item_total
            })
        
        tax = subtotal * 0.18
        grand_total = subtotal + tax
        
        # Generate order ID
        import time
        order_id = f"ORD_{int(time.time())}"
        
        # CLEAR CART after successful checkout
        db.execute(text("DELETE FROM cart WHERE user_session = 'demo_session'"))
        db.commit()
        
        return {
            "success": True,
            "message": "Order placed successfully! 🎉",
            "order": {
                "order_id": order_id,
                "items": order_items,
                "subtotal": round(subtotal, 2),
                "tax_gst": round(tax, 2),
                "grand_total": round(grand_total, 2),
                "status": "confirmed",
                "timestamp": str(time.time())
            },
            "next_steps": [
                "Order confirmed",
                "Invoice generated",
                "Processing shipment"
            ]
        }
    except Exception as e:
        return {"error": str(e)}