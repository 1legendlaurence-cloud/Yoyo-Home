import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { db, storage } from '../firebase';
import { formatFcfa } from '../format';
import { ImageResizeError, resizeDishImageToWebp } from '../imageResize';
import type { MenuCategoryDoc, MenuItemDoc, RestaurantDoc } from '../types';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsImagePlaceholder,
  EatsSkeleton,
} from './BaseUi';

interface EatsMenuTabProps {
  lang: Lang;
  restaurant: RestaurantDoc;
  onNotify: (msg: string) => void;
}

export function EatsMenuTab({ lang, restaurant, onNotify }: EatsMenuTabProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';

  const [categories, setCategories] = useState<MenuCategoryDoc[]>([]);
  const [items, setItems] = useState<MenuItemDoc[]>([]);
  const [loading, setLoading] = useState(true);

  // Category state
  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState<MenuCategoryDoc | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [catBusy, setCatBusy] = useState(false);

  // Dish modal state
  const [dishPanelOpen, setDishPanelOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItemDoc | null>(null);
  const [dishCatId, setDishCatId] = useState('');
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishPhotoUrl, setDishPhotoUrl] = useState('');
  const [dishAvailable, setDishAvailable] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [dishError, setDishError] = useState<string | null>(null);
  const [savingDish, setSavingDish] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement | null>(null);

  // Confirm delete dish
  const [deleteTarget, setDeleteTarget] = useState<MenuItemDoc | null>(null);

  useEffect(() => {
    if (!catMenuOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (
        catDropdownRef.current &&
        !catDropdownRef.current.contains(event.target as Node)
      ) {
        setCatMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setCatMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEsc, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEsc, true);
    };
  }, [catMenuOpen]);

  const copy = isFr
    ? {
        categoriesTitle: 'Catégories',
        addCatPlaceholder: 'Nouvelle catégorie',
        addCatBtn: 'Ajouter',
        renameTitle: 'Renommer la catégorie',
        save: 'Enregistrer',
        cancel: 'Annuler',
        moveUp: 'Monter',
        moveDown: 'Descendre',
        dishesTitle: 'Plats',
        addDish: 'Ajouter un plat',
        editDish: 'Modifier le plat',
        catLabel: 'Catégorie',
        nameLabel: 'Nom du plat',
        descLabel: 'Courte description',
        descPlaceholder: 'Ingrédients, accompagnement…',
        priceLabel: 'Prix',
        photoLabel: 'Photo',
        photoUpload: 'Choisir une photo',
        photoUploading: 'Envoi…',
        photoHint: 'Max 5 Mo',
        photoTooLarge: 'Fichier trop lourd (maximum 5 Mo).',
        photoBadType: 'Choisissez une image valide.',
        photoFailed: 'Impossible d’envoyer la photo. Réessayez.',
        orDivider: 'ou',
        photoUrlLabel: 'Ou lien d’image',
        available: 'Disponible',
        soldOut: 'Indisponible',
        deleteDish: 'Supprimer',
        deleteTitle: 'Supprimer ce plat ?',
        deleteBody: 'Cette action est définitive.',
        confirmDelete: 'Oui, supprimer',
        keepDish: 'Garder',
        emptyCats: 'Ajoutez d’abord une catégorie pour créer vos plats.',
        emptyDishes: 'Aucun plat dans cette catégorie.',
        saved: 'Enregistré.',
        badDishName: 'Entrez un nom de plat.',
        badPrice: 'Entrez un prix entier valide.',
        needCategory: 'Choisissez une catégorie.',
      }
    : {
        categoriesTitle: 'Categories',
        addCatPlaceholder: 'New category',
        addCatBtn: 'Add',
        renameTitle: 'Rename category',
        save: 'Save',
        cancel: 'Cancel',
        moveUp: 'Move up',
        moveDown: 'Move down',
        dishesTitle: 'Dishes',
        addDish: 'Add dish',
        editDish: 'Edit dish',
        catLabel: 'Category',
        nameLabel: 'Dish name',
        descLabel: 'Short description',
        descPlaceholder: 'Ingredients, sides…',
        priceLabel: 'Price',
        photoLabel: 'Photo',
        photoUpload: 'Choose photo',
        photoUploading: 'Uploading…',
        photoHint: 'Max 5 MB',
        photoTooLarge: 'File is too large (maximum 5 MB).',
        photoBadType: 'Please choose a valid image file.',
        photoFailed: 'Could not upload photo. Please try again.',
        orDivider: 'or',
        photoUrlLabel: 'Or image link',
        available: 'Available',
        soldOut: 'Sold out',
        deleteDish: 'Delete',
        deleteTitle: 'Delete this dish?',
        deleteBody: 'This cannot be undone.',
        confirmDelete: 'Yes, delete',
        keepDish: 'Keep dish',
        emptyCats: 'Add a category first before adding dishes.',
        emptyDishes: 'No dishes in this category yet.',
        saved: 'Saved.',
        badDishName: 'Enter a dish name.',
        badPrice: 'Enter a valid whole FCFA price.',
        needCategory: 'Choose a category.',
      };

  const loadMenu = useCallback(async () => {
    try {
      const [catSnap, itemSnap] = await Promise.all([
        getDocs(query(collection(db, 'restaurants', restaurant.id, 'categories'), limit(50))),
        getDocs(query(collection(db, 'restaurants', restaurant.id, 'items'), limit(200))),
      ]);

      const cats = catSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuCategoryDoc, 'id'>) }))
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const dishes = itemSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItemDoc, 'id'>) }))
        .sort((a, b) => a.sortOrder - b.sortOrder);

      setCategories(cats);
      setItems(dishes);
    } catch {
      onNotify(dict.error_generic);
    } finally {
      setLoading(false);
    }
  }, [dict.error_generic, onNotify, restaurant.id]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  const handleAddCategory = async (event: FormEvent) => {
    event.preventDefault();
    const clean = newCatName.trim().slice(0, 80);
    if (!clean || catBusy) return;
    setCatBusy(true);
    try {
      const catRef = doc(collection(db, 'restaurants', restaurant.id, 'categories'));
      const nextSort =
        categories.length > 0 ? Math.max(...categories.map((c) => c.sortOrder)) + 1 : 1;
      await setDoc(catRef, {
        restaurantId: restaurant.id,
        name: clean,
        sortOrder: nextSort,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewCatName('');
      onNotify(copy.saved);
      await loadMenu();
    } catch {
      onNotify(dict.error_generic);
    } finally {
      setCatBusy(false);
    }
  };

  const handleSaveRenameCat = async () => {
    if (!editingCat || catBusy) return;
    const clean = editingCatName.trim().slice(0, 80);
    if (!clean) return;
    setCatBusy(true);
    try {
      await updateDoc(doc(db, 'restaurants', restaurant.id, 'categories', editingCat.id), {
        name: clean,
        updatedAt: serverTimestamp(),
      });
      setEditingCat(null);
      onNotify(copy.saved);
      await loadMenu();
    } catch {
      onNotify(dict.error_generic);
    } finally {
      setCatBusy(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= categories.length || catBusy) return;
    const current = categories[index];
    const target = categories[swapIndex];
    setCatBusy(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'restaurants', restaurant.id, 'categories', current.id), {
        sortOrder: target.sortOrder === current.sortOrder ? swapIndex + 1 : target.sortOrder,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'restaurants', restaurant.id, 'categories', target.id), {
        sortOrder: target.sortOrder === current.sortOrder ? index + 1 : current.sortOrder,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await loadMenu();
    } catch {
      onNotify(dict.error_generic);
    } finally {
      setCatBusy(false);
    }
  };

  const openNewDish = (defaultCatId?: string) => {
    setEditingDish(null);
    setDishCatId(defaultCatId || categories[0]?.id || '');
    setDishName('');
    setDishDesc('');
    setDishPrice('');
    setDishPhotoUrl('');
    setDishAvailable(true);
    setPhotoError(null);
    setDishError(null);
    setCatMenuOpen(false);
    setDishPanelOpen(true);
  };

  const openEditDish = (dish: MenuItemDoc) => {
    setEditingDish(dish);
    setDishCatId(dish.categoryId);
    setDishName(dish.name);
    setDishDesc(dish.description);
    setDishPrice(String(dish.priceFcfa));
    setDishPhotoUrl(dish.photoUrl || '');
    setDishAvailable(dish.isAvailable);
    setPhotoError(null);
    setDishError(null);
    setCatMenuOpen(false);
    setDishPanelOpen(true);
  };

  const handlePhotoSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const resized = await resizeDishImageToWebp(file);
      const fileRef = ref(
        storage,
        `restaurants/${restaurant.id}/dishes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`
      );
      await uploadBytes(fileRef, resized.blob, { contentType: 'image/webp' });
      const url = await getDownloadURL(fileRef);
      setDishPhotoUrl(url);
    } catch (err) {
      if (err instanceof ImageResizeError) {
        setPhotoError(err.code === 'too_large' ? copy.photoTooLarge : copy.photoBadType);
      } else {
        setPhotoError(copy.photoFailed);
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveDish = async (event: FormEvent) => {
    event.preventDefault();
    if (savingDish || uploadingPhoto) return;
    setDishError(null);

    const cleanName = dishName.trim().slice(0, 100);
    const cleanDesc = dishDesc.trim().slice(0, 240);
    const parsedPrice = Math.round(Number(dishPrice));

    if (!dishCatId) {
      setDishError(copy.needCategory);
      return;
    }
    if (!cleanName) {
      setDishError(copy.badDishName);
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 500000) {
      setDishError(copy.badPrice);
      return;
    }

    const safeUrl = dishPhotoUrl.trim();
    if (
      safeUrl &&
      safeUrl.length <= 500 &&
      !safeUrl.startsWith('https://') &&
      !safeUrl.startsWith('/')
    ) {
      setDishError(copy.photoFailed);
      return;
    }

    setSavingDish(true);
    try {
      if (editingDish) {
        await updateDoc(doc(db, 'restaurants', restaurant.id, 'items', editingDish.id), {
          categoryId: dishCatId,
          name: cleanName,
          description: cleanDesc,
          priceFcfa: parsedPrice,
          photoUrl: safeUrl.slice(0, 500),
          isAvailable: dishAvailable,
          updatedAt: serverTimestamp(),
        });
      } else {
        const itemRef = doc(collection(db, 'restaurants', restaurant.id, 'items'));
        const catItems = items.filter((it) => it.categoryId === dishCatId);
        const nextSort =
          catItems.length > 0 ? Math.max(...catItems.map((it) => it.sortOrder)) + 1 : 1;
        await setDoc(itemRef, {
          restaurantId: restaurant.id,
          categoryId: dishCatId,
          name: cleanName,
          description: cleanDesc,
          priceFcfa: parsedPrice,
          photoUrl: safeUrl.slice(0, 500),
          isAvailable: dishAvailable,
          sortOrder: nextSort,
          isSample: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setDishPanelOpen(false);
      onNotify(copy.saved);
      await loadMenu();
    } catch {
      setDishError(dict.error_generic);
    } finally {
      setSavingDish(false);
    }
  };

  const handleToggleAvailable = async (dish: MenuItemDoc) => {
    try {
      await updateDoc(doc(db, 'restaurants', restaurant.id, 'items', dish.id), {
        isAvailable: !dish.isAvailable,
        updatedAt: serverTimestamp(),
      });
      setItems((prev) =>
        prev.map((it) => (it.id === dish.id ? { ...it, isAvailable: !it.isAvailable } : it))
      );
      onNotify(copy.saved);
    } catch {
      onNotify(dict.error_generic);
    }
  };

  const handleConfirmDeleteDish = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteDoc(doc(db, 'restaurants', restaurant.id, 'items', target.id));
      setItems((prev) => prev.filter((it) => it.id !== target.id));
      onNotify(copy.saved);
    } catch {
      onNotify(dict.error_generic);
    }
  };

  if (loading) {
    return (
      <div className="eats-dash-list" aria-busy="true">
        <EatsCard variant="sand" className="eats-dash-order-card">
          <EatsSkeleton height="24px" width="40%" />
          <EatsSkeleton height="48px" width="100%" />
        </EatsCard>
      </div>
    );
  }

  return (
    <div className="eats-mtab">
      <section className="eats-dash-group">
        <p className="eats-menu-category-title">{copy.categoriesTitle}</p>

        <EatsCard variant="sand" className="eats-mtab-card">
          <form className="eats-promo-row" onSubmit={handleAddCategory}>
            <input
              type="text"
              className="eats-input"
              placeholder={copy.addCatPlaceholder}
              value={newCatName}
              maxLength={80}
              disabled={catBusy}
              onChange={(e) => setNewCatName(e.target.value)}
            />
            <EatsButton
              type="submit"
              variant="deep-green"
              disabled={catBusy || !newCatName.trim()}
              className="eats-promo-apply-btn"
            >
              {copy.addCatBtn}
            </EatsButton>
          </form>

          {categories.length > 0 && (
            <div className="eats-mtab-cat-list">
              {categories.map((cat, index) => (
                <div key={cat.id} className="eats-mtab-cat-row">
                  <span className="eats-dish-name">{cat.name}</span>
                  <div className="eats-mtab-cat-actions">
                    <button
                      type="button"
                      className="eats-mtab-icon-btn"
                      disabled={catBusy || index === 0}
                      aria-label={copy.moveUp}
                      onClick={() => void handleMoveCategory(index, -1)}
                    >
                      <ArrowUp size={16} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="eats-mtab-icon-btn"
                      disabled={catBusy || index === categories.length - 1}
                      aria-label={copy.moveDown}
                      onClick={() => void handleMoveCategory(index, 1)}
                    >
                      <ArrowDown size={16} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="eats-mtab-icon-btn"
                      disabled={catBusy}
                      aria-label={copy.renameTitle}
                      onClick={() => {
                        setEditingCat(cat);
                        setEditingCatName(cat.name);
                      }}
                    >
                      <Pencil size={16} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </EatsCard>
      </section>

      <section className="eats-dash-group">
        <div className="eats-admin-header">
          <p className="eats-menu-category-title">{copy.dishesTitle}</p>
          {categories.length > 0 && (
            <button
              type="button"
              className="eats-admin-toggle-btn"
              onClick={() => openNewDish()}
            >
              <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>{copy.addDish}</span>
            </button>
          )}
        </div>

        {categories.length === 0 ? (
          <EatsCard variant="sand" className="eats-checkout-card">
            <p className="eats-home-empty-text">{copy.emptyCats}</p>
          </EatsCard>
        ) : (
          categories.map((cat) => {
            const catDishes = items.filter((it) => it.categoryId === cat.id);
            return (
              <div key={cat.id} className="eats-dash-group">
                <p className="eats-mtab-subhead">{cat.name}</p>
                {catDishes.length === 0 ? (
                  <EatsCard variant="sand" className="eats-mtab-empty-card">
                    <p className="eats-home-card-time">{copy.emptyDishes}</p>
                  </EatsCard>
                ) : (
                  <div className="eats-dash-list">
                    {catDishes.map((dish) => (
                      <EatsCard key={dish.id} variant="sand" className="eats-mtab-dish-card">
                        <div className="eats-mtab-dish-top">
                          {dish.photoUrl ? (
                            <img
                              src={dish.photoUrl}
                              alt={dish.name}
                              className="eats-mtab-dish-img"
                            />
                          ) : (
                            <EatsImagePlaceholder className="eats-mtab-dish-img" />
                          )}
                          <div className="eats-dish-info">
                            <span className="eats-dish-name">{dish.name}</span>
                            {dish.description && (
                              <span className="eats-dish-desc">{dish.description}</span>
                            )}
                            <span className="eats-price">{formatFcfa(dish.priceFcfa)}</span>
                          </div>
                        </div>

                        <div className="eats-mtab-dish-actions">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={dish.isAvailable}
                            className="eats-mtab-card-switch-btn"
                            onClick={() => void handleToggleAvailable(dish)}
                          >
                            <span
                              className={`eats-mtab-card-switch-label ${
                                dish.isAvailable ? 'is-on' : 'is-off'
                              }`}
                            >
                              {dish.isAvailable ? copy.available : copy.soldOut}
                            </span>
                            <span
                              className={`dish-switch-track ${dish.isAvailable ? 'is-on' : ''}`}
                              aria-hidden="true"
                            >
                              <span className="dish-switch-thumb" />
                            </span>
                          </button>

                          <div className="eats-mtab-cat-actions">
                            <button
                              type="button"
                              className="eats-mtab-icon-btn"
                              aria-label={copy.editDish}
                              onClick={() => openEditDish(dish)}
                            >
                              <Pencil size={16} strokeWidth={2.4} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="eats-mtab-icon-btn"
                              aria-label={copy.deleteDish}
                              onClick={() => setDeleteTarget(dish)}
                            >
                              <Trash2 size={16} strokeWidth={2.4} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </EatsCard>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      <EatsBottomPanel
        open={Boolean(editingCat)}
        title={copy.renameTitle}
        onClose={() => setEditingCat(null)}
      >
        <div className="eats-checkout-form">
          <input
            type="text"
            className="eats-input"
            value={editingCatName}
            maxLength={80}
            onChange={(e) => setEditingCatName(e.target.value)}
          />
          <div className="eats-sheet-actions">
            <EatsButton
              variant="primary"
              fullWidth
              disabled={catBusy || !editingCatName.trim()}
              onClick={() => void handleSaveRenameCat()}
            >
              {copy.save}
            </EatsButton>
            <EatsButton variant="secondary" fullWidth onClick={() => setEditingCat(null)}>
              {copy.cancel}
            </EatsButton>
          </div>
        </div>
      </EatsBottomPanel>

      <EatsBottomPanel
        open={dishPanelOpen}
        title={editingDish ? copy.editDish : copy.addDish}
        onClose={() => {
          setCatMenuOpen(false);
          setDishPanelOpen(false);
        }}
        backdropClassName="dish-sheet-backdrop"
        panelClassName="dish-sheet"
        titleClassName="dish-sheet-title"
        disableEscapeClose={catMenuOpen}
      >
        <form className="dish-form" onSubmit={handleSaveDish} noValidate>
          <div className="dish-field" ref={catDropdownRef}>
            <span className="dish-label" id="dish-cat-label">
              {copy.catLabel}
            </span>
            <div className="dish-select-wrap">
              <button
                type="button"
                className={`dish-select-trigger ${catMenuOpen ? 'is-open' : ''}`}
                aria-labelledby="dish-cat-label"
                aria-haspopup="listbox"
                aria-expanded={catMenuOpen}
                onClick={() => setCatMenuOpen((prev) => !prev)}
              >
                <span className="dish-select-value">
                  {categories.find((c) => c.id === dishCatId)?.name || copy.needCategory}
                </span>
                <ChevronDown
                  size={18}
                  strokeWidth={2}
                  className={`dish-select-chevron ${catMenuOpen ? 'is-open' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {catMenuOpen && (
                <div className="dish-select-menu" role="listbox" aria-labelledby="dish-cat-label">
                  {categories.map((cat) => {
                    const isSelected = cat.id === dishCatId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`dish-select-option ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => {
                          setDishCatId(cat.id);
                          setCatMenuOpen(false);
                        }}
                      >
                        <span>{cat.name}</span>
                        {isSelected && <Check size={18} strokeWidth={2.2} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="dish-field">
            <label htmlFor="mtab-name" className="dish-label">
              {copy.nameLabel}
            </label>
            <input
              id="mtab-name"
              type="text"
              className="dish-input"
              maxLength={100}
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
            />
          </div>

          <div className="dish-field">
            <label htmlFor="mtab-desc" className="dish-label">
              {copy.descLabel}
            </label>
            <textarea
              id="mtab-desc"
              rows={3}
              className="dish-textarea"
              placeholder={copy.descPlaceholder}
              maxLength={240}
              value={dishDesc}
              onChange={(e) => setDishDesc(e.target.value)}
            />
          </div>

          <div className="dish-field">
            <label htmlFor="mtab-price" className="dish-label">
              {copy.priceLabel}
            </label>
            <div className="dish-price-wrap">
              <input
                id="mtab-price"
                type="number"
                inputMode="numeric"
                min={0}
                max={500000}
                className="dish-input dish-price-input"
                value={dishPrice}
                onChange={(e) => setDishPrice(e.target.value)}
              />
              <span className="dish-price-suffix" aria-hidden="true">
                FCFA
              </span>
            </div>
          </div>

          <div className="dish-field">
            <span className="dish-label">{copy.photoLabel}</span>
            {dishPhotoUrl && (
              <img src={dishPhotoUrl} alt="" className="eats-mtab-preview-img" />
            )}
            <label className="dish-upload-box">
              <Upload size={18} strokeWidth={2} aria-hidden="true" />
              <span>{uploadingPhoto ? copy.photoUploading : copy.photoUpload}</span>
              <input
                type="file"
                accept="image/*"
                className="eats-sr-only-field"
                disabled={uploadingPhoto}
                onChange={(e) => void handlePhotoSelect(e)}
              />
            </label>
            <span className="dish-hint">{copy.photoHint}</span>
            {photoError && (
              <p className="dish-error" role="alert">
                {photoError}
              </p>
            )}

            <div className="dish-or-divider" aria-hidden="true">
              <span className="dish-or-line" />
              <span className="dish-or-text">{copy.orDivider}</span>
              <span className="dish-or-line" />
            </div>

            <label htmlFor="mtab-photo-url" className="dish-label">
              {copy.photoUrlLabel}
            </label>
            <input
              id="mtab-photo-url"
              type="url"
              className="dish-input"
              placeholder="https://"
              value={dishPhotoUrl}
              onChange={(e) => setDishPhotoUrl(e.target.value)}
            />
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={dishAvailable}
            className="dish-switch-row"
            onClick={() => setDishAvailable((prev) => !prev)}
          >
            <span className="dish-switch-label">{copy.available}</span>
            <span
              className={`dish-switch-track ${dishAvailable ? 'is-on' : ''}`}
              aria-hidden="true"
            >
              <span className="dish-switch-thumb" />
            </span>
          </button>

          {dishError && (
            <p className="dish-error" role="alert">
              {dishError}
            </p>
          )}

          <div className="dish-actions">
            <button
              type="submit"
              className="dish-save-btn"
              disabled={savingDish || uploadingPhoto}
            >
              {copy.save}
            </button>
            <button
              type="button"
              className="dish-cancel-btn"
              onClick={() => {
                setCatMenuOpen(false);
                setDishPanelOpen(false);
              }}
            >
              {copy.cancel}
            </button>
          </div>
        </form>
      </EatsBottomPanel>

      <EatsBottomPanel
        open={Boolean(deleteTarget)}
        title={copy.deleteTitle}
        onClose={() => setDeleteTarget(null)}
      >
        <p className="eats-home-empty-text mb-5">{copy.deleteBody}</p>
        <div className="eats-sheet-actions">
          <EatsButton variant="primary" fullWidth onClick={() => void handleConfirmDeleteDish()}>
            {copy.confirmDelete}
          </EatsButton>
          <EatsButton variant="secondary" fullWidth onClick={() => setDeleteTarget(null)}>
            {copy.keepDish}
          </EatsButton>
        </div>
      </EatsBottomPanel>
    </div>
  );
}
