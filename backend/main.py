from typing import List
from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from database import engine, get_db
import models, schemas, auth

# Esto crea las tablas en PostgreSQL si no existen
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="API Centro Médico Real Méndez")

# Configuración de CORS para permitir peticiones desde el Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, reemplaza "*" por la URL de tu frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Conexión exitosa con el Backend"}

@app.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.Usuario).filter(models.Usuario.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(
        data={"sub": user.email, "rol": user.rol}
    )
    return {"access_token": access_token, "token_type": "bearer"}

# --- RUTAS PÚBLICAS (Para el Frontend de Marketing) ---

@app.get("/public/medicos", response_model=List[schemas.Medico])
def get_public_medicos(db: Session = Depends(get_db)):
    return db.query(models.Medico).all()

@app.get("/public/especialidades", response_model=List[schemas.Especialidad])
def get_public_especialidades(db: Session = Depends(get_db)):
    return db.query(models.Especialidad).all()

@app.post("/public/agendar", status_code=status.HTTP_201_CREATED)
def create_appointment_public(cita: schemas.CitaCreate, db: Session = Depends(get_db)):
    new_appointment = models.Cita(**cita.dict())
    db.add(new_appointment)
    db.commit()
    db.refresh(new_appointment)
    return {"message": "Cita solicitada exitosamente", "id": new_appointment.id}

@app.get("/public/blog/posts")
def get_blog_posts(db: Session = Depends(get_db)):
    return db.query(models.Post).order_by(models.Post.fecha_creacion.desc()).all()

# --- RUTAS DE ADMINISTRACIÓN ---

# Ejemplo de ruta protegida para Admin y Recepcionista
@app.get("/citas/pendientes")
def get_pending_appointments(
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(auth.staff_required)
):
    return db.query(models.Cita).filter(models.Cita.estado == "pendiente").all()

# Ejemplo de ruta SOLO para Admin
@app.post("/usuarios/crear")
def create_user(
    user: schemas.UserCreate,
    db: Session = Depends(get_db),
    admin: models.Usuario = Depends(auth.admin_required)
):
    # Lógica para crear usuario aquí...
    pass
    db_user = db.query(models.Usuario).filter(models.Usuario.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=400, 
            detail="El correo electrónico ya está registrado"
        )
    
    new_user = models.Usuario(
        email=user.email,
        nombre=user.nombre,
        rol=user.rol,
        hashed_password=auth.get_password_hash(user.password)
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user