"""Fetch exercise photos + instructions from yuhonas/free-exercise-db (Unlicense / public domain).
Writes public/exercises/<slug>-{0,1}.jpg and src/db/demos.json. Run: python scripts/fetch-demos.py <exercises.json>"""
import json, os, re, sys, urllib.request
M = {
 'Barbell Bench Press':'Barbell Bench Press - Medium Grip','Incline Barbell Bench Press':'Barbell Incline Bench Press - Medium Grip',
 'Dumbbell Bench Press':'Dumbbell Bench Press','Incline Dumbbell Press':'Incline Dumbbell Press','Chest Fly':'Dumbbell Flyes',
 'Push-Up':'Pushups','Cable Crossover':'Cable Crossover','Deadlift':'Barbell Deadlift','Barbell Row':'Bent Over Barbell Row',
 'Dumbbell Row':'One-Arm Dumbbell Row','Pull-Up':'Pullups','Chin-Up':'Chin-Up','Lat Pulldown':'Wide-Grip Lat Pulldown',
 'Seated Cable Row':'Seated Cable Rows','Overhead Press':'Standing Military Press','Dumbbell Shoulder Press':'Dumbbell Shoulder Press',
 'Lateral Raise':'Side Lateral Raise','Rear Delt Fly':'Reverse Flyes','Face Pull':'Face Pull','Shrug':'Barbell Shrug',
 'Barbell Curl':'Barbell Curl','Dumbbell Curl':'Dumbbell Bicep Curl','Hammer Curl':'Hammer Curls','Triceps Pushdown':'Triceps Pushdown',
 'Skull Crusher':'EZ-Bar Skullcrusher','Overhead Triceps Extension':'Standing Overhead Barbell Triceps Extension','Dip':'Dips - Triceps Version',
 'Back Squat':'Barbell Full Squat','Front Squat':'Front Barbell Squat','Leg Press':'Leg Press','Romanian Deadlift':'Romanian Deadlift',
 'Lunge':'Dumbbell Lunges','Bulgarian Split Squat':'Split Squats','Leg Extension':'Leg Extensions','Leg Curl':'Seated Leg Curl',
 'Calf Raise':'Standing Calf Raises','Hip Thrust':'Barbell Hip Thrust','Plank':'Plank','Hanging Leg Raise':'Hanging Leg Raise',
 'Cable Crunch':'Cable Crunch','Ab Wheel Rollout':'Ab Roller','Kettlebell Swing':'One-Arm Kettlebell Swings','Goblet Squat':'Goblet Squat',
 'Kettlebell Clean':'One-Arm Kettlebell Clean','Kettlebell Snatch':'One-Arm Kettlebell Snatch','Kettlebell Press':'Alternating Kettlebell Press',
 'Turkish Get-Up':'Kettlebell Turkish Get-Up (Squat style)','Kettlebell Row':'One-Arm Kettlebell Row','Kettlebell Windmill':'Kettlebell Windmill',
 'Kettlebell Halo':'Kettlebell Halo','Farmer Carry':"Farmer's Walk",
 'Incline Dumbbell Curl':'Incline Dumbbell Curl','Cable Curl':'Standing Biceps Cable Curl','Preacher Curl':'Preacher Curl',
 'Concentration Curl':'Concentration Curls','Close-Grip Bench Press':'Close-Grip Barbell Bench Press',
 'Triceps Kickback':'Tricep Dumbbell Kickback',
}
slug=lambda s: re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
db={e['name']:e for e in json.load(open(sys.argv[1],encoding='utf-8'))}
os.makedirs('public/exercises',exist_ok=True)
# Keep entries already in demos.json as they are: upstream renames/edits must not drop or change shipped demos.
out=json.load(open('src/db/demos.json',encoding='utf-8')) if os.path.exists('src/db/demos.json') else {}
for mine,theirs in M.items():
    if 'builtin-'+slug(mine) in out: continue
    e=db.get(theirs)
    if not e: print('MISSING',mine,theirs); continue
    files=[]
    for i,img in enumerate(e['images'][:2]):
        fn=f'{slug(mine)}-{i}.jpg'
        dest='public/exercises/'+fn
        if not os.path.exists(dest):
            urllib.request.urlretrieve('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'+urllib.request.quote(img),dest)
        files.append(fn)
    out['builtin-'+slug(mine)]={'images':files,'muscles':e['primaryMuscles'],'steps':e['instructions']}
json.dump(out,open('src/db/demos.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(out),'exercises')
