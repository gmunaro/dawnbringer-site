## Recorta o cacador do site (fundo transparente): a run real de luta_base.gd, vestida como na luta.
##   --saida=pasta ; grava <nome>_<quadro>.png de cada pose (parado, ataque, morto, reerguido)
extends Node
const Base := preload("res://tools/capture/luta/luta_base.gd")
const LADO := 1600

func _ready() -> void:
	var a := {}
	for s in OS.get_cmdline_user_args():
		var kv := s.trim_prefix("--").split("=", true, 1)
		a[kv[0]] = kv[1] if kv.size() > 1 else ""
	var flow := Base.to_landlord("ironbound_penitent", 41)
	flow.run.appearance["skin"] = String(a.get("pele", "ebony"))
	Base.equip(flow, String(a["loadout"]))
	var hero := flow.hero_fighter()
	var items := RunItems.equipped(flow)
	for caso: Array in [["parado", {}], ["reerguido", {"kind": Afterlife.ZOMBIE_ID, "items": items}]]:
		var vp := SubViewport.new()
		vp.size = Vector2i(LADO, LADO)
		vp.transparent_bg = true
		vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		add_child(vp)
		var raiz := Node2D.new()
		raiz.scale = Vector2.ONE * float(a.get("zoom", "7"))
		raiz.position = Vector2(LADO * 0.5, LADO * 0.92)
		vp.add_child(raiz)
		var v := FighterView.new()
		raiz.add_child(v)
		HeroLook.follow(v._body, hero.get_meta(HeroLook.META, {}))
		v.setup(hero.sprite, false, 0)
		if (caso[1] as Dictionary).is_empty():
			v.set_equipment(items)
		else:
			v.set_afterlife(caso[1])
		v.set_home(Vector2.ZERO)
		for q in 4:
			await get_tree().create_timer(0.45).timeout
			await RenderingServer.frame_post_draw
			var im := vp.get_texture().get_image()
			im.save_png("%s/%s_%d.png" % [a["saida"], caso[0], q])
			print("[cacador] %s %d usado=%s altura=%.1f" % [caso[0], q, im.get_used_rect(), v.sprite_height()])
		vp.queue_free()
	get_tree().quit()
