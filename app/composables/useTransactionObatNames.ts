type TransactionItemLike = {
    obat_id?: string | number | null
    ObatID?: string | number | null
    obatId?: string | number | null
    id_obat?: string | number | null
    nama_obat?: string | null
    Nama?: string | null
    nama?: string | null
    name?: string | null
    obat_nama?: string | null
    obatName?: string | null
    [key: string]: any
}

const normalizeKey = (value: unknown) => String(value ?? '').trim()

const extractObatId = (item: TransactionItemLike) =>
    normalizeKey(item?.obat_id ?? item?.ObatID ?? item?.obatId ?? item?.id_obat)

const extractObatName = (item: any): string => {
    if (!item || typeof item !== 'object') return '-'
    const candidate =
        item.nama_obat ||
        item.nama ||
        item.Nama ||
        item.name ||
        item.obat_nama ||
        item.obatName

    if (candidate && typeof candidate === 'string' && candidate.trim() !== '' && candidate.trim() !== '-') {
        return candidate.trim()
    }
    return '-'
}

export const useTransactionObatNames = () => {
    const config = useRuntimeConfig()
    const cache = useState<Record<string, Record<string, string>>>(
        'transaction_obat_name_cache',
        () => ({})
    )
    const singleObatCache = useState<Record<string, string>>(
        'transaction_single_obat_name_cache',
        () => ({})
    )

    const pendingRequests = new Map<string, Promise<Record<string, string>>>()

    const resolveMap = async (apotekId?: string | number | null) => {
        const key = normalizeKey(apotekId)
        if (!key) return {}

        if (cache.value[key]) return cache.value[key]

        if (pendingRequests.has(key)) {
            return await pendingRequests.get(key)!
        }

        const fetchPromise = (async () => {
            try {
                const res: any = await $fetch(`${config.public.apiBase}/apotek/${key}/obat`, {
                    params: { limit: 100 },
                    headers: {
                        'ngrok-skip-browser-warning': 'true'
                    }
                })

                const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
                const map: Record<string, string> = {}

                for (const item of list) {
                    const id = normalizeKey(
                        item?.ID ?? item?.id ?? item?.obat_id ?? item?.obatId ?? item?.uuid
                    )
                    const name = extractObatName(item)

                    if (id && name !== '-') map[id] = name
                }

                cache.value[key] = map
                return map
            } catch (err) {
                console.error(`Gagal memuat daftar obat apotek ${key}`, err)
                return {}
            } finally {
                pendingRequests.delete(key)
            }
        })()

        pendingRequests.set(key, fetchPromise)
        return await fetchPromise
    }

    const resolveObatName = async (apotekId?: string | number | null, obatId?: string | number | null) => {
        const key = normalizeKey(obatId)
        if (!key) return '-'

        if (singleObatCache.value[key]) {
            return singleObatCache.value[key]
        }

        const map = await resolveMap(apotekId)
        if (map[key]) {
            singleObatCache.value[key] = map[key]
            return map[key]
        }

        // Fallback: coba cari langsung per item obat
        try {
            const res: any = await $fetch(`${config.public.apiBase}/obat/${key}`, {
                headers: {
                    'ngrok-skip-browser-warning': 'true'
                }
            })
            const obatData = res?.data || res
            const name = extractObatName(obatData)
            if (name !== '-') {
                singleObatCache.value[key] = name
                if (apotekId && cache.value[normalizeKey(apotekId)]) {
                    cache.value[normalizeKey(apotekId)][key] = name
                }
                return name
            }
        } catch {
            // Abaikan jika tidak ditemukan
        }

        return '-'
    }

    const enrichItems = async (apotekId?: string | number | null, items: TransactionItemLike[] = []) => {
        const map = await resolveMap(apotekId)

        return await Promise.all(items.map(async (item) => {
            const obatId = extractObatId(item)
            const savedName = extractObatName(item)

            if (savedName !== '-') {
                return {
                    ...item,
                    obat_nama: savedName
                }
            }

            let name = map[obatId]
            if ((!name || name === '-') && obatId) {
                name = await resolveObatName(apotekId, obatId)
            }

            return {
                ...item,
                obat_nama: (name && name !== '-') ? name : '-'
            }
        }))
    }

    const summarizeItems = async (apotekId?: string | number | null, items: TransactionItemLike[] = []) => {
        const enriched = await enrichItems(apotekId, items)
        const names = enriched
            .map((item: any) => String(item?.obat_nama || '').trim())
            .filter((name) => name && name !== '-')

        const unique = Array.from(new Set(names))
        return unique.length ? unique.join(', ') : '-'
    }

    return {
        resolveMap,
        resolveObatName,
        enrichItems,
        summarizeItems
    }
}
