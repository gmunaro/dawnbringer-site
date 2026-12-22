## Grava uma tela da luta do site a partir da run real de luta_base.gd (nada de fixture):
##   --champion= --seed= --loadout=id:nivel,... [--loadout-b=...]
##   --shot=fight     a luta como o jogo a toca (RunFlow.fight_boss + BattleHost); --json= grava a linha do tempo
##   --shot=landlord  a ficha do Landlord com a run nesta tela (Phase.BOSS)
##   --shot=build     a ficha do caçador (BuildSheet) com este equipamento
extends Node

const Base := preload("res://tools/capture/luta/luta_base.gd")
const RUN := preload("res://scenes/run/run.tscn")

var _args := {}
var _frame0 := 0
var _marks: Array = []


func _ready() -> void:
	for s in OS.get_cmdline_user_args():
		var kv := s.trim_prefix("--").split("=", true, 1)
		_args[kv[0]] = kv[1] if kv.size() > 1 else ""
	TranslationServer.set_locale("en")
	get_viewport().gui_disable_input = true
	FxPlayer.reseed(FxPlayer.DEFAULT_SEED)
	FighterView.reseed_beats(1)
	var flow := Base.to_landlord(String(_args["champion"]), int(_args["seed"]))
	if _args.has("pele"):
		flow.run.appearance["skin"] = String(_args["pele"])
	Base.equip(flow, String(_args["loadout"]))
	if _args.has("purse"):
		flow.run.purse = int(_args["purse"])
	print("[luta] svg=%s boss=%s hp=%d nivel=%d bolsa=%d" % [ArtFlags.svg(), flow.boss_id, flow.run.hp, flow.run.level, flow.run.purse])
	if String(_args["shot"]) == "fight":
		await _fight(flow)
	else:
		_screen(flow)


func _screen(flow: RunFlow) -> void:
	Game.flow = flow
	if String(_args["shot"]) == "build":
		flow.phase = RunFlow.Phase.WORLD
	var screen: RunScreen = RUN.instantiate()
	screen.auto_finish = false
	add_child(screen)
	if String(_args["shot"]) == "build":
		await get_tree().create_timer(3.2).timeout
		screen.open_build_sheet()


func _fight(flow: RunFlow) -> void:
	var stats := _stats(flow.hero_fighter())
	var items := RunItems.equipped(flow)
	var backdrop := RunItems.backdrop(flow, true)
	var foes := flow.boss_foes(flow.boss_def())
	var again := BattleSim.simulate_group(flow.boss_hero(flow.boss_choice), foes)
	var out := flow.fight_boss()
	var r: BattleResult = out["result"]
	var same := JSON.stringify(r.events) == JSON.stringify(again.events) and r.winner == again.winner
	print("[luta] vencedor=%s rodada=%d sobrou heroi=%d landlord=%d duas_simulacoes_iguais=%s hash=%s" % [r.winner, r.turns,
		r.hero_hp_left, r.enemy_hp_left, same, JSON.stringify(r.events).sha256_text()])
	stats["items"] = _items(items)
	var foe := _stats(out["enemy"])
	foe["items"] = _items_of(flow.boss_def().get("items", []))
	foe["passive"] = String(flow.boss_def().get("telegraph", ""))
	stats["level"] = flow.run.level
	stats["skills"] = flow.run.nodes
	var host := BattleHost.new()
	host.review_enabled = false
	add_child(host)
	if _args.has("limpo"):  # a pagina desenha a vida; a cena sai sem painel
		host.battle._ui.modulate.a = 0.0
		var velho: BattlePopups = host.battle._popups
		var novo := SoNumeros.new()
		novo.name = "PopupsNumeros"
		velho.add_sibling(novo)
		novo.bind(host.battle._views)
		host.battle._popups = novo
		velho.queue_free()
		for c in host.battle.get_children():  # a vinheta pontilhada do jogo: a pagina desenha a dela
			if c is Sprite2D:
				(c as Sprite2D).visible = false
	host.battle.event_played.connect(func(i: int) -> void: _marks.append([i, Engine.get_process_frames()]))
	_frame0 = 0
	await host.play(out, backdrop, items, 1.0, false)
	var end := Engine.get_process_frames()
	_write(r, stats, foe, end)
	await get_tree().create_timer(1.2).timeout
	get_tree().quit()


func _write(r: BattleResult, hero: Dictionary, foe: Dictionary, end: int) -> void:
	var rows: Array = []
	var hp: int = hero["hp"]
	var arm := 0
	var ehp: int = foe["hp"]
	var earm: int = foe["shield"]
	for m: Array in _marks:
		var e: Dictionary = r.events[m[0]]
		var mine := String(e.get("target", "")) == "hero"
		if e.has("hp"):
			if mine: hp = int(e["hp"])
			else: ehp = int(e["hp"])
		if e.has("arm"):
			if mine: arm = int(e["arm"])
			else: earm = int(e["arm"])
		if String(e["type"]) == "stat" and String(e.get("stat", "")) == "arm":
			if mine: arm = int(e["value"])
			else: earm = int(e["value"])
		rows.append({"t": m[1] / 30.0, "frame": m[1], "round": int(e.get("turn", 0)), "hero_hp": hp, "hero_shield": arm,
			"landlord_hp": ehp, "landlord_shield": earm, "event": e})
	var out := {"champion": _args["champion"], "seed": int(_args["seed"]), "loadout": _args["loadout"], "winner": r.winner,
		"final_round": r.turns, "hero_hp_left": r.hero_hp_left, "landlord_hp_left": r.enemy_hp_left,
		"events_sha256": JSON.stringify(r.events).sha256_text(), "end_frame": end, "hero": hero, "landlord": foe, "timeline": rows}
	var f := FileAccess.open(String(_args["json"]), FileAccess.WRITE)
	f.store_string(JSON.stringify(out, "\t"))


func _stats(f: Fighter) -> Dictionary:
	return {"id": f.id, "name": f.display_name, "hp": f.hp, "max_hp": f.max_hp, "atk": f.atk, "def": f.def, "shield": f.arm, "spd": f.spd}


func _items(shown: Array[Dictionary]) -> Array:
	return shown.map(func(d: Dictionary) -> Dictionary: return _item(d, int(d["level"])))


func _items_of(entries: Array) -> Array:
	return entries.map(func(e: Dictionary) -> Dictionary: return _item(ContentDB.item(String(e["id"])), int(e["level"])))


func _item(d: Dictionary, level: int) -> Dictionary:
	var re := RegEx.create_from_string("\\[img[^\\]]*\\][^\\[]*\\[/img\\]|\\[/?[^\\]]*\\]")
	return {"id": d["id"], "name": d["name"], "level": level, "type": Inventory.item_type(d), "text": re.sub(ItemText.describe(d, level), "", true).strip_edges()}


## Os avisos da batalha sem palavras: so dano e cura, que nao precisam de traducao na pagina.
class SoNumeros extends BattlePopups:
	func say(_side: String, _text: String, _color: Color, _icon: Texture2D = null) -> void:
		pass
	func callout(_side: String, _text: String, _color: Color) -> void:
		pass
	func word(_side: String, _text: String, _color: Color) -> void:
		pass
