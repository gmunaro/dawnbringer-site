## Busca headless: a run do site (campeao e semente) com o Dark Hood fixo e mais 2 pecas. Uma linha por conjunto.
extends SceneTree
const Base := preload("res://tools/capture/luta/luta_base.gd")

func _init() -> void:
	var weapons: Array[String] = []
	var gear: Array[String] = []
	for it in ContentDB.items():
		if Base.FAMILIES.has(String(it.family)) and not bool(it.get("unique", false)) and String(it.rarity) in ["common", "rare"] and String(it.id) != "hangmans_hood":
			(weapons if String(it.slot) == "weapon" else gear).append(String(it.id))
	var flow := Base.to_landlord("ironbound_penitent", 41)
	var hp0 := flow.run.hp
	var foes := flow.boss_foes(flow.boss_def())
	print("BUSCA boss=%s hp=%d armas=%d pecas=%d" % [flow.boss_id, hp0, weapons.size(), gear.size()])
	for w in weapons:
		for i in gear.size():
			for j in range(i + 1, gear.size()):
				var types := {}
				var ok := true
				for id: String in ["hangmans_hood", gear[i], gear[j]]:
					var t := Inventory.item_type(ContentDB.item(id))
					types[t] = int(types.get(t, 0)) + 1
					ok = ok and types[t] <= Inventory.type_limit(t)
				if not ok:
					continue
				var load := "%s:1,hangmans_hood:1,%s:1,%s:1" % [w, gear[i], gear[j]]
				flow.run.hp = hp0
				Base.equip(flow, load)
				var r := BattleSim.simulate_group(flow.hero_fighter(), foes)
				print("L\t%s\t%d\t%d\t%d\t%d" % [load, int(r.hero_won()), r.turns, r.hero_hp_left, r.enemy_hp_left])
	quit()
